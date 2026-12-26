/* Atlas — Klientë, Punë, Pagesa, Oferta.
   Aplikacion offline: të dhënat ruhen në telefon (IndexedDB). */
'use strict';

const APP_VERSION = '1.9.0';
/* A po punon si APK (Capacitor)? Atëherë ndarja e skedarëve bëhet me plugin-et native. */
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

/* ═══════════════ Gjendja ═══════════════ */
const S = { settings: null, customers: [], jobs: [], payments: [], quotes: [], parts: [] };

const DEFAULT_SETTINGS = {
  key: 'app',
  userName: '',
  companyName: '',
  companyAddress: '',
  companyPhone: '',
  companyEmail: '',
  companyNipt: '',
  currency: '€',
  vat: 20,
  quotePrefix: 'OF',
  quoteNext: 1,
  quoteValidDays: 30,
  quoteTerms: 'Oferta është e vlefshme 30 ditë nga data e lëshimit.\nPagesa kryhet brenda 15 ditëve nga përfundimi i punës.',
  lastBackup: null,
  waApp: '',
  baseGeo: null,
  navApp: 'google',
  dayCheck: true,
  dayCheckHour: '19:00',
  dayClosed: '',
  autoBackup: true,
  autoBackupLast: 0,
  proformaPrefix: 'PF',
  proformaNext: 1,
  bankInfo: '',
  pinHash: '',
  pinBio: false,
  catalog: [],
  hourRate: 0,
  kmRate: 0,
  notifEnabled: true,
  notifHour: '08:00',
};

const JOB_STATUS = {
  planned:     { label: 'Planifikuar', c: 'neutral' },
  in_progress: { label: 'Në punë',     c: 'accent' },
  waiting:     { label: 'Pret pjesë',  c: 'warn' },
  done:        { label: 'Përfunduar',  c: 'ok' },
  cancelled:   { label: 'Anuluar',     c: 'bad' },
};
const ACTIVE_JOB = ['planned', 'in_progress', 'waiting'];

const QUOTE_STATUS = {
  draft:    { label: 'Draft',    c: 'neutral' },
  sent:     { label: 'Dërguar',  c: 'accent' },
  accepted: { label: 'Pranuar',  c: 'ok' },
  rejected: { label: 'Refuzuar', c: 'bad' },
};

const EXP_CATS = { parts: 'Pjesë / materiale', fuel: 'Karburant', tools: 'Vegla / pajisje', transport: 'Transport / udhëtim', other: 'Të tjera' };
const UNITS = ['copë', 'orë', 'ditë', 'm', 'm²', 'kg', 'set', 'km', 'shërbim'];

/* ═══════════════ Ikona (vija, stil Fluent) ═══════════════ */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.6 3.2-5.5 6.5-5.5s6 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.5c2.6.2 4.6 1.8 5 4.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M3 12.5h18"/>',
  wallet: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1V6a2 2 0 0 1 2-2h11"/><circle cx="16" cy="13.5" r="1.2"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  chat: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  whatsapp: '<path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6Z"/><path d="M9.3 8.6c-.4 1.6.9 4 2.6 5.4 1.3 1 2.6 1.4 3.5 1l.6-1.3-1.8-1-1 .8c-.8-.4-1.6-1.2-2-2l.7-1-1-1.8Z"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  pen: '<path d="M3 21c3-1 5-3 7-6l9-9a2 2 0 0 0-3-3l-9 9c-3 2-5 4-6 7"/><path d="M14 21h7"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  fingerprint: '<path d="M12 11v4a6 6 0 0 1-1.5 4"/><path d="M8.5 8.5A5 5 0 0 1 17 12v2a10 10 0 0 1-1 4.5"/><path d="M5 12a7 7 0 0 1 12.5-4.3"/><path d="M8 16.5A8 8 0 0 0 9 12a3 3 0 0 1 6 0"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4Z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrowRight: '<path d="M9 6l6 6-6 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  install: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M12 8v7M9 12l3 3 3-3"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ═══════════════ Ndihmës ═══════════════ */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const sum = (arr, f) => arr.reduce((s, x) => s + num(typeof f === 'function' ? f(x) : x[f]), 0);

function isoDate(d) {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
}
const todayISO = () => isoDate(new Date());
function addDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDate(d); }
function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }

const MONTHS = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
const MONTHS_SHORT = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gus', 'sht', 'tet', 'nën', 'dhj'];
const DAYS = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'];

function fmtDate(iso, long = false) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const cur = new Date().getFullYear();
  if (long) return `${d} ${MONTHS[m - 1]} ${y}`;
  return y === cur ? `${d} ${MONTHS_SHORT[m - 1]}` : `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}
function fmtDateNum(iso) { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; }
function dayLabel(iso) {
  if (!iso) return '';
  const t = todayISO();
  if (iso === t) return 'Sot';
  if (iso === addDays(t, 1)) return 'Nesër';
  if (iso === addDays(t, -1)) return 'Dje';
  return fmtDate(iso);
}
function fmtNum(n) {
  n = Math.round(num(n) * 100) / 100;
  const neg = n < 0;
  const [i, d] = Math.abs(n).toFixed(2).split('.');
  return (neg ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d;
}
const money = (n) => `${fmtNum(n)} ${S.settings.currency}`;
function initials(name) {
  const p = String(name || '?').trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || '?') + (p.length > 1 ? p[p.length - 1][0] : (p[0]?.[1] || ''))).toUpperCase();
}
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const badge = (label, c) => `<span class="badge b-${c}">${esc(label)}</span>`;

/* ═══════════════ Të dhënat ═══════════════ */
const getC = (id) => S.customers.find((x) => x.id === id);
const getJ = (id) => S.jobs.find((x) => x.id === id);
const getP = (id) => S.payments.find((x) => x.id === id);
const getQ = (id) => S.quotes.find((x) => x.id === id);
const cName = (id) => getC(id)?.name || '';
const isActiveJob = (j) => ACTIVE_JOB.includes(j.status);
const isIncome = (p) => p.type !== 'expense';
/* Arkëtimet e një pagese: lista [{date, amount}]. Të dhënat e vjetra pa listë: 'paid' = paguar plotësisht. */
function payList(p) {
  if (!isIncome(p)) return [];
  if (Array.isArray(p.paid) && p.paid.length) return p.paid;
  if (p.status === 'paid' && !Array.isArray(p.paid)) return [{ date: p.paidDate || p.date || '', amount: num(p.amount) }];
  return [];
}
const r2 = (x) => Math.round(x * 100) / 100;
const paidOf = (p) => r2(sum(payList(p), 'amount'));
const dueOf = (p) => (isIncome(p) ? Math.max(0, r2(num(p.amount) - paidOf(p))) : 0);
const payState = (p) => (!isIncome(p) ? 'expense' : dueOf(p) <= 0 ? 'paid' : paidOf(p) > 0 ? 'partial' : 'pending');
/* Mban status/paidDate në rregull pas çdo ndryshimi të arkëtimeve */
function syncPay(p) {
  if (!isIncome(p)) { p.status = 'paid'; return p; }
  if (!Array.isArray(p.paid)) p.paid = payList(p).map((x) => ({ ...x }));
  p.status = payState(p);
  const last = [...p.paid].sort((a, b) => (a.date || '').localeCompare(b.date || '')).pop();
  p.paidDate = last ? last.date : '';
  return p;
}
/* Sa është arkëtuar në një muaj (YYYY-MM), duke llogaritur edhe pagesat e pjesshme */
function collectedIn(month) {
  let total = 0, count = 0;
  for (const p of S.payments) for (const x of payList(p)) if ((x.date || '').startsWith(month)) { total += num(x.amount); count++; }
  return { total: r2(total), count };
}
function payBadge(p) {
  const st = payState(p);
  if (st === 'expense') return badge('Shpenzim', 'neutral');
  if (st === 'paid') return badge('Paguar', 'ok');
  if (isOverdue(p)) return badge(st === 'partial' ? 'Pjesërisht · vonesë' : 'Me vonesë', 'bad');
  return st === 'partial' ? badge('Pjesërisht', 'accent') : badge('Pa paguar', 'warn');
}
const jobQty = (j) => (j.qty === undefined || j.qty === null || j.qty === '' ? 1 : num(j.qty));
const jobHourRate = (j) => (j.hourRate != null ? num(j.hourRate) : num(S.settings.hourRate));
const jobKmRate = (j) => (j.kmRate != null ? num(j.kmRate) : num(S.settings.kmRate));
const jobTotal = (j) => r2(num(j.price) * jobQty(j) + num(j.hours) * jobHourRate(j) + num(j.km) * jobKmRate(j) + jobPartsTotal(j));
const isOverdue = (p) => dueOf(p) > 0 && p.dueDate && p.dueDate < todayISO();

async function loadAll() {
  const [c, j, p, q, st, pa] = await Promise.all([
    DB.all('customers'), DB.all('jobs'), DB.all('payments'), DB.all('quotes'), DB.get('settings', 'app'), DB.all('parts'),
  ]);
  S.customers = c; S.jobs = j; S.payments = p; S.quotes = q; S.parts = pa;
  S.settings = Object.assign({}, DEFAULT_SETTINGS, st || {});
}

async function save(store, obj) {
  const now = Date.now();
  if (!obj.createdAt) obj.createdAt = now;
  obj.updatedAt = now;
  if (obj.id == null) delete obj.id;
  const id = await DB.put(store, obj);
  obj.id = id;
  const arr = S[store];
  const i = arr.findIndex((x) => x.id === id);
  if (i >= 0) arr[i] = obj; else arr.push(obj);
  return obj;
}

async function saveSettings() { await DB.put('settings', S.settings); }

/* Fshin regjistrat dhe ofron "Zhbëj" */
async function removeRecords(list, message, afterHash) {
  for (const { store, obj } of list) {
    await DB.del(store, obj.id);
    S[store] = S[store].filter((x) => x.id !== obj.id);
  }
  if (afterHash) location.replace(afterHash); else render();
  toast(message, 'Zhbëj', async () => {
    for (const { store, obj } of list) {
      await DB.put(store, obj);
      if (!S[store].some((x) => x.id === obj.id)) S[store].push(obj);
    }
    render();
    toast('U rikthye');
  });
}

function customerBalance(id) {
  return r2(sum(S.payments.filter((p) => p.customerId === id), dueOf));
}
/* Pagesat e një pune: të lidhura direkt, ose me ofertën nga e cila u krijua puna */
function jobPays(id) {
  const j = getJ(id);
  const qid = j && j.quoteId;
  return S.payments.filter((p) => p.jobId === id || (qid && !p.jobId && p.quoteId === qid));
}
function jobPaid(id) {
  return r2(sum(jobPays(id), paidOf) + creditUsedForJob(id));
}
function jobBilled(id) {
  return r2(sum(jobPays(id).filter(isIncome), 'amount') + creditUsedForJob(id));
}
function quoteTotals(q) {
  const sub = sum(q.items || [], (i) => num(i.qty) * num(i.price));
  const disc = sub * num(q.discount) / 100;
  const base = sub - disc;
  const vat = base * num(q.vat) / 100;
  return { sub, disc, base, vat, total: base + vat };
}
function nextQuoteNumber() {
  const s = S.settings;
  return `${s.quotePrefix || 'OF'}-${new Date().getFullYear()}-${String(s.quoteNext || 1).padStart(3, '0')}`;
}
async function takeQuoteNumber() {
  const n = nextQuoteNumber();
  S.settings.quoteNext = (S.settings.quoteNext || 1) + 1;
  await saveSettings();
  return n;
}
function jobSort(a, b) {
  // Punët me datë të afërt para; pa datë në fund
  if (a.date && b.date) return a.date.localeCompare(b.date);
  if (a.date) return -1;
  if (b.date) return 1;
  return (b.createdAt || 0) - (a.createdAt || 0);
}
function customerOptions(includeEmpty = true) {
  const opts = [...S.customers].sort((a, b) => (a.name || '').localeCompare(b.name || '')).map((c) => [String(c.id), c.name]);
  return includeEmpty ? [['', '— Pa klient —'], ...opts] : opts;
}
function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = '355' + d.slice(1);
  return d;
}

/* ═══════════════ Router ═══════════════ */
let currentList = null;   // funksioni që rindërton listën kur shkruan në kërkim
let lastRoute = '';
let navDepth = 0;

function parseHash() {
  const h = location.hash.slice(1) || '/home';
  const [path, qs] = h.split('?');
  return { parts: path.split('/').filter(Boolean), q: Object.fromEntries(new URLSearchParams(qs || '')), path };
}

function render() {
  queueDigest();
  const { parts, q, path } = parseHash();
  const [route, idStr] = parts;
  const id = Number(idStr);
  currentList = null;
  let v;
  switch (route) {
    case 'home': v = viewHome(); break;
    case 'customers': v = viewCustomers(q); break;
    case 'customer': v = viewCustomer(id); break;
    case 'jobs': v = viewJobs(q); break;
    case 'job': v = viewJob(id); break;
    case 'payments': v = viewPayments(q); break;
    case 'quotes': v = viewQuotes(q); break;
    case 'quote': v = viewQuote(id); break;
    case 'settings': v = viewSettings(); break;
    case 'catalog': v = viewCatalog(); break;
    case 'stats': v = viewStats(q); break;
    case 'machine': v = viewMachine(id, parts[2]); break;
    case 'services': v = viewServices(); break;
    case 'agenda': v = viewAgenda(q); break;
    case 'search': v = viewSearch(); break;
    case 'daycheck': v = viewDayCheck(); break;
    case 'stock': v = viewStock(q); break;
    case 'warranty': v = viewWarranty(); break;
    default: location.replace('#/home'); return;
  }
  const app = $('#app');
  app.innerHTML = topbar(v) + `<main class="content${v.tab ? '' : ' no-nav'}">${v.body}</main>`
    + (v.fab ? `<button class="fab" data-action="${v.fab}" aria-label="Shto">${icon('plus')}</button>` : '')
    + (v.tab ? bottomNav(v.tab) : '');
  if (path !== lastRoute) { window.scrollTo(0, 0); lastRoute = path; }
  if (v.after) v.after();
}

function topbar(v) {
  const back = v.back ? `<button class="icon-btn" data-action="back" data-to="${esc(v.back)}" aria-label="Kthehu">${icon('back')}</button>` : '';
  const acts = (v.actions || []).map((a) =>
    `<button class="icon-btn" data-action="${a.action}" ${a.id != null ? `data-id="${a.id}"` : ''}${a.to ? ` data-to="${esc(a.to)}"` : ''} aria-label="${esc(a.label)}" title="${esc(a.label)}">${icon(a.icon)}</button>`).join('');
  return `<header class="topbar${v.back ? ' has-back' : ''}">${back}<h1>${esc(v.title)}</h1>${acts}</header>`;
}

function bottomNav(tab) {
  const items = [
    ['home', 'Kreu', 'home'], ['customers', 'Klientë', 'people'], ['jobs', 'Punë', 'briefcase'],
    ['payments', 'Pagesa', 'wallet'], ['quotes', 'Oferta', 'doc'], ['stock', 'Magazina', 'box'],
  ];
  return `<nav class="bottomnav">${items.map(([r, l, i]) =>
    `<a href="#/${r}" data-action="tab" data-to="#/${r}" class="${tab === r ? 'on' : ''}">${icon(i)}<span>${l}</span></a>`).join('')}</nav>`;
}

/* ═══════════════ Pamja: Kreu ═══════════════ */
function viewHome() {
  const s = S.settings;
  const t = todayISO();
  const month = t.slice(0, 7);
  const income = S.payments.filter(isIncome);
  const pending = income.filter((p) => dueOf(p) > 0);
  const collected = collectedIn(month);
  const active = S.jobs.filter(isActiveJob);
  const openQ = S.quotes.filter((q) => q.status === 'draft' || q.status === 'sent');
  const overdue = pending.filter(isOverdue).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const upcoming = [...active].sort(jobSort).slice(0, 6);
  const hasData = S.customers.length + S.jobs.length + S.payments.length + S.quotes.length > 0;
  const backupDue = hasData && (!s.lastBackup || Date.now() - s.lastBackup > 7 * 864e5);

  const h = new Date().getHours();
  const hello = h < 12 ? 'Mirëmëngjes' : h < 18 ? 'Mirëdita' : 'Mirëmbrëma';
  const now = new Date();
  const dateLine = `${DAYS[now.getDay()].replace(/^e /, '').replace(/^./, (c) => c.toUpperCase())}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;

  let body = `<div class="greet"><h2>${hello}${s.userName ? ', ' + esc(s.userName) : ''}</h2><p>${dateLine}</p></div>`;

  if (backupDue) {
    const days = s.lastBackup ? Math.floor((Date.now() - s.lastBackup) / 864e5) : null;
    body += `<div class="notice warn">${icon('shield')}<div class="grow"><b>Bëj një backup</b>
      ${days == null ? 'Nuk ke bërë asnjë backup ende.' : `Backup-i i fundit para ${days} ditësh.`}
      Të dhënat jetojnë vetëm në këtë telefon.<br>
      <button class="btn sm" data-action="backup-share">${icon('share')} Ruaj backup tani</button></div></div>`;
  }

  if (!hasData) {
    body += `<div class="notice info">${icon('people')}<div class="grow"><b>Mirë se vjen në Atlas</b>
      Fillo duke shtuar klientin e parë. ${s.companyName ? '' : 'Plotëso edhe të dhënat e firmës te Cilësimet, që të dalin në oferta.'}
      <div class="btn-row" style="margin-top:8px"><button class="btn sm primary" data-action="new-customer">${icon('plus')} Klient i ri</button>
      ${s.companyName ? '' : `<button class="btn sm" data-action="go" data-to="#/settings">${icon('gear')} Cilësimet</button>`}</div></div></div>`;
  }

  const nowHM = new Date().toTimeString().slice(0, 5);
  if (s.dayCheck !== false && nowHM >= (s.dayCheckHour || '19:00') && s.dayClosed !== todayISO() && hasData) {
    body += `<a class="notice info" href="#/daycheck">${icon('check')}<div class="grow"><b>Kontrolli i ditës</b><div class="muted">Mbyll punët dhe shëno arkëtimet e sotme — 2 minuta</div></div></a>`;
  }
  body += `<div class="tiles">
    <a class="tile" href="#/payments?f=pending"><div class="tile-label">Për t'u mbledhur</div><div class="tile-value">${money(sum(pending, dueOf))}</div><div class="tile-sub">${pl(pending.length, 'pagesë', 'pagesa')}${overdue.length ? ` · <span style="color:var(--bad)">${overdue.length} me vonesë</span>` : ''}</div></a>
    <a class="tile" href="#/payments?f=paid"><div class="tile-label">Arkëtuar këtë muaj</div><div class="tile-value">${money(collected.total)}</div><div class="tile-sub">${pl(collected.count, 'arkëtim', 'arkëtime')}</div></a>
    <a class="tile" href="#/jobs"><div class="tile-label">Punë aktive</div><div class="tile-value">${active.length}</div><div class="tile-sub">${(() => { const w = active.filter((j) => j.status === 'waiting').length; return w ? `${w} ${w === 1 ? 'pret' : 'presin'} pjesë` : '&nbsp;'; })()}</div></a>
    <a class="tile" href="#/quotes?f=open"><div class="tile-label">Oferta në pritje</div><div class="tile-value">${openQ.length}</div><div class="tile-sub">${money(sum(openQ, (q) => quoteTotals(q).total))}</div></a>
  </div>`;

  body += `<div class="quick">
    <button data-action="new-customer">${icon('people')}Klient</button>
    <button data-action="new-job">${icon('briefcase')}Punë</button>
    <button data-action="new-payment">${icon('wallet')}Pagesë</button>
    <button data-action="new-quote">${icon('doc')}Ofertë</button>
    <button data-action="invoice-import">${icon('upload')}Faturë</button>
  </div>`;

  if (overdue.length) {
    body += section('Pagesa me vonesë', `<div class="list">${overdue.slice(0, 5).map(paymentRow).join('')}</div>`, overdue.length > 5 ? ['Të gjitha', '#/payments?f=pending'] : null);
  }
  const svcSoon = allServices().filter((x) => daysBetween(todayISO(), x.m.svcNext) <= 14);
  const lowSt = S.parts.filter(partLow);
  if (lowSt.length) body += section('Pak në stok', `<div class="list">${lowSt.slice(0, 4).map(partRow).join('')}</div>`, ['Të gjitha', '#/stock?f=low']);
  const wSoon = allWarranties().filter((x) => x.until >= todayISO() && daysBetween(todayISO(), x.until) <= 14);
  if (wSoon.length) body += section('Garanci që skadojnë', `<div class="list">${wSoon.slice(0, 4).map(warrantyRow).join('')}</div>`, ['Të gjitha', '#/warranty']);
  const lowCr = S.customers.filter(creditLow);
  if (lowCr.length) body += section('Kredi e ulët', `<div class="list">${lowCr.map((c) => `<a class="row" href="#/customer/${c.id}"><div class="avatar sm">${esc(initials(c.name))}</div><div class="row-main"><div class="row-title">${esc(c.name)}</div><div class="row-sub">Kredia e parapaguar po mbaron</div></div><div class="row-end"><span class="amount neg">${money(creditBalance(c))}</span></div></a>`).join('')}</div>`);
  if (svcSoon.length) body += section('Servise periodike', `<div class="list">${svcSoon.slice(0, 4).map(svcRow).join('')}</div>`, ['Të gjitha', '#/services']);
  body += section('Punët në vijim',
    upcoming.length ? `<div class="list">${upcoming.map(jobRow).join('')}</div>` : `<div class="list"><div class="empty-line">Nuk ka punë aktive</div></div>`,
    active.length > 6 ? ['Të gjitha', '#/jobs'] : null);
  if (openQ.length) {
    const recentQ = [...openQ].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3);
    body += section('Oferta pa përgjigje', `<div class="list">${recentQ.map(quoteRow).join('')}</div>`, openQ.length > 3 ? ['Të gjitha', '#/quotes?f=open'] : null);
  }

  return { title: 'Atlas', tab: 'home', body, actions: [{ icon: 'search', action: 'go', to: '#/search', label: 'Kërko' }, { icon: 'chart', action: 'go', to: '#/stats', label: 'Pasqyra' }, { icon: 'gear', action: 'settings', label: 'Cilësimet' }] };
}

function section(title, inner, link) {
  return `<div class="section"><div class="section-head"><h2>${esc(title)}</h2>${link ? `<a class="link" href="${link[1]}">${esc(link[0])}</a>` : ''}</div>${inner}</div>`;
}
function sectionWithAdd(title, inner, action, data) {
  const attrs = Object.entries(data || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return `<div class="section"><div class="section-head"><h2>${esc(title)}</h2><button class="link" data-action="${action}" ${attrs}>${icon('plus')} Shto</button></div>${inner}</div>`;
}

/* ═══════════════ Rreshtat e listave ═══════════════ */
function jobRow(j) {
  const st = JOB_STATUS[j.status] || JOB_STATUS.planned;
  const sub = [cName(j.customerId), j.date ? dayLabel(j.date) : ''].filter(Boolean).join(' · ') || 'Pa klient';
  const late = isActiveJob(j) && j.date && j.date < todayISO();
  return `<a class="row" href="#/job/${j.id}"><div class="row-main"><div class="row-title">${esc(j.title)}</div>
    <div class="row-sub"${late ? ' style="color:var(--bad)"' : ''}>${esc(sub)}</div></div>
    <div class="row-end">${badge(st.label, st.c)}${jobTotal(j) ? `<span class="muted">${money(jobTotal(j))}</span>` : ''}</div></a>`;
}

function paymentRow(p) {
  const income = isIncome(p);
  const title = p.description || (income ? 'Pagesë' : 'Shpenzim');
  const st = payState(p);
  let state;
  if (!income) state = [EXP_CATS[p.category], p.date ? fmtDate(p.date) : ''].filter(Boolean).join(' · ');
  else if (st === 'paid') { const d = p.paidDate || payList(p).slice(-1)[0]?.date || p.date; state = 'Paguar ' + (d ? fmtDate(d) : ''); }
  else if (isOverdue(p)) state = `Vonesë ${daysBetween(p.dueDate, todayISO())} ditë`;
  else state = p.dueDate ? 'Afati ' + dayLabel(p.dueDate) : 'Pa paguar';
  if (st === 'partial') state = `Mbetur ${money(dueOf(p))} · ` + state;
  const sub = [cName(p.customerId), state].filter(Boolean).join(' · ');
  const b = payBadge(p);
  const cls = !income ? 'neg' : st === 'paid' ? 'pos' : 'warn';
  return `<div class="row" data-action="open-payment" data-id="${p.id}"><div class="row-main"><div class="row-title">${esc(title)}</div>
    <div class="row-sub">${esc(sub)}</div></div><div class="row-end"><span class="amount ${cls}">${income ? '' : '−'}${money(p.amount)}</span>${b}</div></div>`;
}

function quoteRow(q) {
  const st = QUOTE_STATUS[q.status] || QUOTE_STATUS.draft;
  const sub = [q.number, cName(q.customerId), q.date ? fmtDate(q.date) : ''].filter(Boolean).join(' · ');
  return `<a class="row" href="#/quote/${q.id}"><div class="row-main"><div class="row-title">${esc(q.title || q.number)}</div>
    <div class="row-sub">${esc(sub)}</div></div><div class="row-end"><span class="amount">${money(quoteTotals(q).total)}</span>${(() => { const P = quotePay(q); return P.paid > 0 ? (P.due > 0 ? badge('Pjesërisht', 'accent') : badge('Paguar', 'ok')) : badge(st.label, st.c); })()}</div></a>`;
}

function customerRow(c) {
  const bal = customerBalance(c.id);
  const sub = [c.contact, c.phone].filter(Boolean).join(' · ') || c.address || '';
  return `<a class="row" href="#/customer/${c.id}"><div class="avatar">${esc(initials(c.name))}</div>
    <div class="row-main"><div class="row-title">${esc(c.name)}</div>${sub ? `<div class="row-sub">${esc(sub)}</div>` : ''}</div>
    ${bal > 0 ? `<div class="row-end"><span class="amount warn">${money(bal)}</span><span class="muted">detyrim</span></div>` : ''}</a>`;
}

function chips(base, current, list) {
  return `<div class="chips">${list.map(([k, l]) => `<a class="chip${current === k ? ' on' : ''}" href="#/${base}?f=${k}" data-action="tab" data-to="#/${base}?f=${k}">${esc(l)}</a>`).join('')}</div>`;
}
function searchBox(placeholder) {
  return `<label class="search">${icon('search')}<input type="search" data-search placeholder="${esc(placeholder)}" autocomplete="off"></label>`;
}
const match = (term, ...fields) => !term || fields.some((f) => String(f || '').toLowerCase().includes(term));
function emptyState(ic, title, text, action, label) {
  return `<div class="empty">${icon(ic)}<h3>${esc(title)}</h3><p>${esc(text)}</p>${action ? `<button class="btn primary" data-action="${action}">${icon('plus')} ${esc(label)}</button>` : ''}</div>`;
}

/* ═══════════════ Pamja: Klientët ═══════════════ */
function viewCustomers() {
  const listFn = (term) => {
    term = (term || '').toLowerCase().trim();
    const rows = [...S.customers].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      .filter((c) => match(term, c.name, c.contact, c.phone, c.email, c.address, c.nipt));
    if (!S.customers.length) return emptyState('people', 'Asnjë klient ende', 'Shto klientin e parë për të filluar.', 'new-customer', 'Klient i ri');
    if (!rows.length) return `<div class="list"><div class="empty-line">Asnjë rezultat</div></div>`;
    return `<div class="list">${rows.map(customerRow).join('')}</div>`;
  };
  currentList = listFn;
  return {
    title: 'Klientët', tab: 'customers', fab: 'new-customer',
    body: (S.customers.length ? searchBox('Kërko emër, telefon, NIPT…') : '') + `<div id="list">${listFn('')}</div>`,
  };
}

function viewCustomer(id) {
  const c = getC(id);
  if (!c) return notFound('Klienti', '#/customers');
  const jobs = S.jobs.filter((j) => j.customerId === id).sort((a, b) => (isActiveJob(b) - isActiveJob(a)) || jobSort(a, b));
  const pays = S.payments.filter((p) => p.customerId === id).sort(paymentSort);
  const quotes = S.quotes.filter((q) => q.customerId === id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const bal = customerBalance(id);
  const paid = r2(sum(pays, paidOf));

  const contacts = [];
  if (c.phone) {
    contacts.push(`<a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${icon('phone')}Telefono</a>`);
    contacts.push(`<a href="https://wa.me/${waNumber(c.phone)}" data-action="wa-chat" data-id="${c.id}" target="_blank" rel="noopener">${icon('chat')}WhatsApp</a>`);
  }
  if (c.email) contacts.push(`<a href="mailto:${esc(c.email)}">${icon('mail')}Email</a>`);
  if (locsOf(c)[0] && navUrl(locsOf(c)[0])) contacts.push(navLink(locsOf(c)[0]));
  else if (c.address) contacts.push(`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}" target="_blank" rel="noopener">${icon('pin')}Harta</a>`);

  let body = `<div class="card hero"><div class="avatar lg">${esc(initials(c.name))}</div><h2>${esc(c.name)}</h2>
    ${c.contact ? `<p>${esc(c.contact)}</p>` : ''}${contacts.length ? `<div class="contact-row">${contacts.join('')}</div>` : ''}</div>`;

  body += `<div class="card" style="margin-top:8px"><div class="money-grid">
    <div><span>Detyrim</span><b style="color:${bal > 0 ? 'var(--warn)' : 'inherit'}">${money(bal)}</b></div>
    <div><span>Paguar gjithsej</span><b>${money(paid)}</b></div>
    <div><span>Punë</span><b>${jobs.length}</b></div></div></div>
    ${bal > 0 ? `<div class="btn-row"><button class="btn primary" data-action="statement" data-id="${id}">${icon('doc')} Nxjerrje llogarie</button></div>` : ''}`;

  const info = [
    ['Telefoni', c.phone], ['Email', c.email], ['Adresa', c.address], ['NIPT', c.nipt], ['Shënime', c.notes],
  ].filter(([, v]) => v);
  if (info.length) body += `<div class="card info" style="margin-top:8px">${info.map(([k, v]) => `<div class="info-row"><div class="k">${k}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>`;

  if (c.creditOn) body += creditCard(c);
  body += subsSection(c);
  const locs = locsOf(c);
  const base = S.settings.baseGeo;
  body += `<div class="section"><div class="section-head"><h2>Lokacionet</h2><button class="link" data-action="loc-new" data-id="${id}">${icon('plus')} Shto</button></div>
    ${locs.length ? `<div class="list">${locs.map((l, i) => `<div class="row" data-action="loc-open" data-id="${id}" data-loc="${l.id}"><div class="avatar sm">${icon('pin')}</div><div class="row-main"><div class="row-title">${esc(l.name)}${i === 0 ? ' <span class="muted" style="font-weight:400">· kryesor</span>' : ''}</div>
      <div class="row-sub">${hasGeo(l) ? esc(fmtGeo(l)) + (hasGeo(base) ? ` · ~${roundTripKm(base, l)} km vajtje-ardhje` : '') : 'Link Google Maps'}</div></div>
      <div class="row-end">${navUrl(l) ? `<a class="btn sm" href="${esc(navUrl(l))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Navigo</a>` : ''}</div></div>`).join('')}</div>`
      : '<div class="list"><div class="empty-line">Shto lokacionin e saktë: "Ku jam" kur je te klienti, ose ngjit linkun nga WhatsApp / Google Maps</div></div>'}</div>`;
  const machines = machinesOf(c);
  body += `<div class="section"><div class="section-head"><h2>Makineritë</h2><button class="link" data-action="new-machine" data-id="${id}">${icon('plus')} Shto</button></div>
    ${machines.length ? `<div class="list">${machines.map((m) => machineRow(c, m)).join('')}</div>` : '<div class="list"><div class="empty-line">Shto makineritë e klientit për historikun dhe servisin periodik</div></div>'}</div>`;
  body += sectionWithAdd('Punët', jobs.length ? `<div class="list">${jobs.map(jobRow).join('')}</div>` : `<div class="list"><div class="empty-line">Asnjë punë</div></div>`, 'new-job', { customer: id });
  body += sectionWithAdd('Pagesat', pays.length ? `<div class="list">${pays.map(paymentRow).join('')}</div>` : `<div class="list"><div class="empty-line">Asnjë pagesë</div></div>`, 'new-payment', { customer: id });
  body += sectionWithAdd('Ofertat', quotes.length ? `<div class="list">${quotes.map(quoteRow).join('')}</div>` : `<div class="list"><div class="empty-line">Asnjë ofertë</div></div>`, 'new-quote', { customer: id });
  body += `<div class="danger-zone"><button class="btn danger" data-action="delete-customer" data-id="${id}">${icon('trash')} Fshi klientin</button></div>`;

  return { title: c.name, back: '#/customers', tab: 'customers', body, actions: [{ icon: 'edit', action: 'edit-customer', id, label: 'Ndrysho' }] };
}

/* ═══════════════ Pamja: Punët ═══════════════ */
function viewJobs(q) {
  const f = q.f || 'active';
  const listFn = (term) => {
    term = (term || '').toLowerCase().trim();
    let rows = S.jobs.filter((j) => f === 'all' ? true : f === 'done' ? !isActiveJob(j) : isActiveJob(j));
    rows = rows.filter((j) => match(term, j.title, cName(j.customerId), j.machine, j.description, j.address));
    rows.sort(f === 'active' ? jobSort : (a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
    if (!S.jobs.length) return emptyState('briefcase', 'Asnjë punë ende', 'Krijo punën e parë dhe ndiq statusin e saj.', 'new-job', 'Punë e re');
    if (!rows.length) return `<div class="list"><div class="empty-line">${term ? 'Asnjë rezultat' : f === 'active' ? 'Nuk ka punë aktive' : 'Asnjë punë'}</div></div>`;
    return `<div class="list">${rows.map(jobRow).join('')}</div>`;
  };
  currentList = listFn;
  return {
    title: 'Punët', tab: 'jobs', fab: 'new-job',
    actions: [{ icon: 'calendar', action: 'go', to: '#/agenda', label: 'Agjenda e javës' }, { icon: 'repeat', action: 'go', to: '#/services', label: 'Servise periodike' }],
    body: chips('jobs', f, [['active', 'Aktive'], ['done', 'Mbyllura'], ['all', 'Të gjitha']])
      + (S.jobs.length ? searchBox('Kërko punë, klient, makineri…') : '') + `<div id="list">${listFn('')}</div>`,
  };
}

function viewJob(id) {
  const j = getJ(id);
  if (!j) return notFound('Puna', '#/jobs');
  const c = getC(j.customerId);
  const pays = jobPays(id).sort(paymentSort);
  const paid = jobPaid(id);
  const price = jobTotal(j);
  const quote = j.quoteId ? getQ(j.quoteId) : null;

  let body = `<div class="title-block"><h2>${esc(j.title)}</h2><div class="sub">${c ? `<a href="#/customer/${c.id}">${esc(c.name)}</a>` : 'Pa klient'}${j.date ? ' · ' + esc(fmtDate(j.date, true)) : ''}</div></div>`;

  body += `<div class="section" style="margin-top:12px"><div class="seg">${Object.entries(JOB_STATUS).map(([k, s]) =>
    `<button class="c-${s.c}${j.status === k ? ' on' : ''}" data-action="job-status" data-id="${id}" data-status="${k}">${s.label}</button>`).join('')}</div></div>`;

  const info = [
    ['Data', j.date ? fmtDate(j.date, true) : ''],
    ['Sasia', num(j.price) && jobQty(j) !== 1 ? `${fmtNum(jobQty(j)).replace(/,00$/, '')} ${j.unit || 'copë'} × ${money(j.price)}` : ''],
    ['Orë pune', num(j.hours) ? `${fmtNum(j.hours).replace(/,00$/, '')} orë${jobHourRate(j) ? ' × ' + money(jobHourRate(j)) : ''}` : ''],
    ['Kilometra', num(j.km) ? `${fmtNum(j.km).replace(/,00$/, '')} km${jobKmRate(j) ? ' × ' + money(jobKmRate(j)) : ''}` : ''],
    ['Makineria', j.machine],
    ['Adresa', j.address ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(j.address)}" target="_blank" rel="noopener">${esc(j.address)}</a>` : '', true],
    ['Problemi', j.description],
    ['Puna e kryer', j.workDone],
    ['Pjesët', j.parts],
    ['Shënime private', j.notes],
    ['Oferta', quote ? `<a href="#/quote/${quote.id}">${esc(quote.number)}</a>` : '', true],
  ].filter(([, v]) => v);
  if (info.length) body += `<div class="card info" style="margin-top:16px">${info.map(([k, v, raw]) => `<div class="info-row"><div class="k">${k}</div><div class="v">${raw ? v : esc(v)}</div></div>`).join('')}</div>`;

  const jl = jobLoc(j);
  if (jl && navUrl(jl)) body += `<div class="btn-row" style="margin-top:12px"><a class="btn primary" href="${esc(navUrl(jl))}" target="_blank" rel="noopener">${icon('pin')} Navigo te ${esc(jl.name)}</a></div>`;
  body += `<div class="btn-row" style="margin-top:12px"><button class="btn" data-action="job-report" data-id="${id}">${icon('doc')} Raport ndërhyrjeje</button>
    <button class="btn" data-action="proforma" data-kind="job" data-id="${id}">${icon('wallet')} Proformë${j.proformaNo ? ' ' + esc(j.proformaNo) : ''}</button></div>`;
  body += usedSection(j);
  if (j.sign) body += `<div class="card info" style="margin-top:8px"><div class="info-row"><div class="k">Firmosur</div><div class="v">${esc(j.sign.name || 'Klienti')} · ${esc(fmtDate(j.sign.at, true))}</div></div></div>`;
  const remaining = Math.max(0, price - paid);
  body += `<div class="section"><div class="section-head"><h2>Pagesa</h2><button class="link" data-action="new-payment" data-job="${id}">${icon('plus')} Shto pagesë</button></div>
    <div class="card"><div class="money-grid">
      <div><span>Çmimi</span><b>${price ? money(price) : '—'}</b></div>
      <div><span>Paguar</span><b style="color:var(--ok)">${money(paid)}</b></div>
      <div><span>Mbetur</span><b style="color:${remaining > 0 ? 'var(--warn)' : 'inherit'}">${price ? money(remaining) : '—'}</b></div>
    </div></div>
    ${(() => { const cost = jobCost(j), pr = r2(price - cost); return `<div class="card" style="margin-top:8px"><div class="money-grid">
      <div><span>Shpenzime</span><b style="color:${cost ? 'var(--bad)' : 'inherit'}">${money(cost)}</b></div>
      <div><span>Fitimi</span><b style="color:${!price ? 'inherit' : pr < 0 ? 'var(--bad)' : 'var(--ok)'}">${price ? money(pr) : '—'}</b></div>
      <div><span>Marzhi</span><b>${price ? Math.round(pr / price * 100) + '%' : '—'}</b></div></div>
      <div style="text-align:center;padding:0 0 10px"><button class="link" data-action="new-expense" data-job="${id}">${icon('plus')} Shto shpenzim për këtë punë</button></div></div>`; })()}
    ${pays.length ? `<div class="list" style="margin-top:8px">${pays.map(paymentRow).join('')}</div>` : ''}</div>`;

  body += `<div class="danger-zone"><button class="btn danger" data-action="delete-job" data-id="${id}">${icon('trash')} Fshi punën</button></div>`;
  return { title: 'Puna', back: c ? `#/customer/${c.id}` : '#/jobs', tab: 'jobs', body, actions: [{ icon: 'edit', action: 'edit-job', id, label: 'Ndrysho' }] };
}

/* ═══════════════ Pamja: Pagesat ═══════════════ */
function paymentSort(a, b) {
  const ap = dueOf(a) > 0, bp = dueOf(b) > 0;
  if (ap !== bp) return ap ? -1 : 1;
  if (ap) return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
  return ((b.paidDate || b.date || '')).localeCompare(a.paidDate || a.date || '') || (b.createdAt || 0) - (a.createdAt || 0);
}

function viewPayments(q) {
  const f = q.f || 'all';
  const t = todayISO();
  const month = t.slice(0, 7);
  const income = S.payments.filter(isIncome);
  const pending = income.filter((p) => dueOf(p) > 0);
  const collected = collectedIn(month);
  const expenses = S.payments.filter((p) => !isIncome(p) && (p.date || '').startsWith(month));

  const listFn = (term) => {
    term = (term || '').toLowerCase().trim();
    let rows = S.payments.filter((p) =>
      f === 'pending' ? dueOf(p) > 0
        : f === 'dup' ? duplicatePayments().includes(p)
        : f === 'paid' ? isIncome(p) && paidOf(p) > 0
          : f === 'expense' ? !isIncome(p) : true);
    rows = rows.filter((p) => match(term, p.description, cName(p.customerId), p.notes, fmtNum(p.amount)));
    rows.sort(paymentSort);
    if (!S.payments.length) return emptyState('wallet', 'Asnjë pagesë ende', 'Regjistro pagesat e klientëve dhe shpenzimet.', 'new-payment', 'Pagesë e re');
    if (!rows.length) return `<div class="list"><div class="empty-line">Asnjë rezultat</div></div>`;
    return `<div class="list">${rows.map(paymentRow).join('')}</div>`;
  };
  currentList = listFn;

  const body = `<div class="tiles three" style="margin:0 0 14px">
      <a class="tile" href="#/payments?f=pending"><div class="tile-label">Për t'u mbledhur</div><div class="tile-value" style="color:var(--warn)">${money(sum(pending, dueOf))}</div></a>
      <a class="tile" href="#/payments?f=paid"><div class="tile-label">Arkëtuar (muaji)</div><div class="tile-value" style="color:var(--ok)">${money(collected.total)}</div></a>
      <a class="tile" href="#/payments?f=expense"><div class="tile-label">Shpenzime (muaji)</div><div class="tile-value" style="color:var(--bad)">${money(sum(expenses, 'amount'))}</div></a>
    </div>`
    + (duplicatePayments().length && f !== 'dup' ? `<a class="notice warn" href="#/payments?f=dup">${icon('bell')}<div class="grow"><b>${pl(duplicatePayments().length, 'pagesë duket', 'pagesa duken')} dyfishe</b><div class="muted">I njëjti klient, e njëjta vlerë, e njëjta punë. Kontrolloji dhe fshi tepricën.</div></div></a>` : '')
    + chips('payments', f, [['all', 'Të gjitha'], ['pending', 'Pa paguar'], ['paid', 'Arkëtuar'], ['expense', 'Shpenzime'], ...(duplicatePayments().length ? [['dup', `Dyfishe (${duplicatePayments().length})`]] : [])])
    + (S.payments.length ? searchBox('Kërko përshkrim, klient, shumë…') : '') + `<div id="list">${listFn('')}</div>`;
  return { title: 'Pagesat', tab: 'payments', fab: 'new-payment', body };
}

/* ═══════════════ Pamja: Ofertat ═══════════════ */
function viewQuotes(q) {
  const f = q.f || 'all';
  const listFn = (term) => {
    term = (term || '').toLowerCase().trim();
    let rows = S.quotes.filter((x) => f === 'open' ? (x.status === 'draft' || x.status === 'sent') : f === 'all' ? true : x.status === f);
    rows = rows.filter((x) => match(term, x.number, x.title, cName(x.customerId)));
    rows.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
    if (!S.quotes.length) return emptyState('doc', 'Asnjë ofertë ende', 'Krijo ofertë me artikuj dhe TVSH, pastaj ndaje si PDF.', 'new-quote', 'Ofertë e re');
    if (!rows.length) return `<div class="list"><div class="empty-line">Asnjë rezultat</div></div>`;
    return `<div class="list">${rows.map(quoteRow).join('')}</div>`;
  };
  currentList = listFn;
  return {
    title: 'Ofertat', tab: 'quotes', fab: 'new-quote',
    body: chips('quotes', f, [['all', 'Të gjitha'], ['open', 'Në pritje'], ['accepted', 'Pranuar'], ['rejected', 'Refuzuar']])
      + (S.quotes.length ? searchBox('Kërko numër, titull, klient…') : '') + `<div id="list">${listFn('')}</div>`,
  };
}

function viewQuote(id) {
  const q = getQ(id);
  if (!q) return notFound('Oferta', '#/quotes');
  const c = getC(q.customerId);
  const T = quoteTotals(q);
  const valid = q.date && q.validDays ? addDays(q.date, num(q.validDays)) : '';
  const job = q.jobId ? getJ(q.jobId) : null;

  let body = `<div class="title-block"><h2>${esc(q.title || 'Ofertë')}</h2>
    <div class="sub">${esc(q.number)} · ${c ? `<a href="#/customer/${c.id}">${esc(c.name)}</a>` : 'Pa klient'}</div>
    <div class="sub">${q.date ? 'Data ' + esc(fmtDate(q.date, true)) : ''}${valid ? ' · e vlefshme deri ' + esc(fmtDate(valid, true)) : ''}</div></div>`;

  body += `<div class="btn-row">
    <button class="btn wa" data-action="quote-whatsapp" data-id="${id}">${icon('whatsapp')} WhatsApp</button>
    <button class="btn primary" data-action="quote-share" data-id="${id}">${icon('share')} Ndaj PDF</button>
    ${NATIVE ? '' : `<button class="btn" data-action="quote-download" data-id="${id}">${icon('download')} Shkarko PDF</button>`}</div>
    <div class="btn-row"><button class="btn" data-action="proforma" data-kind="quote" data-id="${id}">${icon('wallet')} Faturë proforma${q.proformaNo ? ' ' + esc(q.proformaNo) : ''}</button></div>
    ${c && !c.phone ? `<div class="muted" style="margin-top:6px;font-size:13px">Klienti nuk ka numër telefoni — WhatsApp do të të kërkojë të zgjedhësh bisedën.</div>` : ''}`;

  body += `<div class="section" style="margin-top:16px"><div class="seg">${Object.entries(QUOTE_STATUS).map(([k, s]) =>
    `<button class="c-${s.c}${q.status === k ? ' on' : ''}" data-action="quote-status" data-id="${id}" data-status="${k}">${s.label}</button>`).join('')}</div></div>`;

  body += `<div class="section"><div class="section-head"><h2>Artikujt</h2></div><div class="card">
    ${(q.items || []).length ? `<table class="qtable">${q.items.map((it) => `<tr><td class="d">${esc(it.desc)}<small>${fmtNum(it.qty).replace(/,00$/, '')} ${esc(it.unit || '')} × ${money(it.price)}</small></td><td class="r">${money(num(it.qty) * num(it.price))}</td></tr>`).join('')}</table>` : '<div class="empty-line">Asnjë artikull</div>'}
    <div class="totals" style="border-top:1px solid var(--stroke)">
      <div><span>Nëntotali</span><span>${money(T.sub)}</span></div>
      ${num(q.discount) ? `<div><span>Zbritje ${fmtNum(q.discount).replace(/,00$/, '')}%</span><span>−${money(T.disc)}</span></div>` : ''}
      <div><span>TVSH ${fmtNum(q.vat).replace(/,00$/, '')}%</span><span>${money(T.vat)}</span></div>
      <div class="grand"><span>Totali</span><span>${money(T.total)}</span></div>
    </div></div></div>`;

  const P = quotePay(q);
  body += `<div class="section"><div class="section-head"><h2>Pagesa</h2><button class="link" data-action="quote-payment" data-id="${id}">${icon('plus')} ${P.list.some((p) => dueOf(p) > 0) ? 'Regjistro arkëtim' : 'Shto pagesë'}</button></div>
    ${P.list.length ? `<div class="card"><div class="money-grid">
      <div><span>Totali</span><b>${money(P.total)}</b></div>
      <div><span>Arkëtuar</span><b style="color:var(--ok)">${money(P.paid)}</b></div>
      <div><span>Mbetur</span><b style="color:${P.due > 0 ? 'var(--warn)' : 'inherit'}">${money(P.due)}</b></div>
    </div></div><div class="list" style="margin-top:8px">${P.list.sort(paymentSort).map(paymentRow).join('')}</div>`
    : `<div class="list"><div class="empty-line">Asnjë pagesë. Kur klienti paguan (edhe gjysmën), shtyp "Shto pagesë".</div></div>`}</div>`;

  const info = [['Shënime', q.notes], ['Kushtet', q.terms]].filter(([, v]) => v);
  if (info.length) body += `<div class="card info" style="margin-top:8px">${info.map(([k, v]) => `<div class="info-row"><div class="k">${k}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>`;

  body += `<div class="btn-row" style="margin-top:16px">
    ${job ? `<a class="btn" href="#/job/${job.id}">${icon('briefcase')} Shiko punën</a>` : `<button class="btn" data-action="quote-to-job" data-id="${id}">${icon('briefcase')} Kthe në punë</button>`}
    <button class="btn" data-action="quote-duplicate" data-id="${id}">${icon('copy')} Dupliko</button></div>`;
  body += `<div class="danger-zone"><button class="btn danger" data-action="delete-quote" data-id="${id}">${icon('trash')} Fshi ofertën</button></div>`;

  return { title: q.number, back: '#/quotes', tab: 'quotes', body, actions: [{ icon: 'edit', action: 'edit-quote', id, label: 'Ndrysho' }] };
}

/* ═══════════════ Pamja: Cilësimet ═══════════════ */
let installPrompt = null;
let persisted = null;

function viewSettings() {
  const s = S.settings;
  const company = [s.companyName, s.companyAddress, s.companyPhone, s.companyEmail, s.companyNipt ? 'NIPT ' + s.companyNipt : ''].filter(Boolean);
  const counts = [pl(S.customers.length, 'klient', 'klientë'), pl(S.jobs.length, 'punë', 'punë'), pl(S.payments.length, 'pagesë', 'pagesa'), pl(S.quotes.length, 'ofertë', 'oferta')].join(' · ');
  const lb = s.lastBackup ? new Date(s.lastBackup) : null;

  let body = section('Profili dhe firma', `<div class="card info">
      <div class="info-row"><div class="k">Emri yt</div><div class="v">${esc(s.userName) || '<span class="muted">—</span>'}</div></div>
      <div class="info-row"><div class="k">Firma</div><div class="v">${company.length ? esc(company.join('\n')) : '<span class="muted">Nuk është plotësuar. Del në krye të ofertave PDF.</span>'}</div></div>
    </div><div class="btn-row"><button class="btn" data-action="edit-company">${icon('edit')} Ndrysho</button></div>`);

  body += section('Oferta dhe monedha', `<div class="card info">
      <div class="info-row"><div class="k">Monedha</div><div class="v">${esc(s.currency)}</div></div>
      <div class="info-row"><div class="k">TVSH</div><div class="v">${fmtNum(s.vat).replace(/,00$/, '')}%</div></div>
      <div class="info-row"><div class="k">Numri tjetër</div><div class="v">${esc(nextQuoteNumber())}</div></div>
      <div class="info-row"><div class="k">Vlefshmëria</div><div class="v">${num(s.quoteValidDays)} ditë</div></div>
      <div class="info-row"><div class="k">Ora e punës</div><div class="v">${num(s.hourRate) ? money(s.hourRate) + ' / orë' : '<span class="muted">—</span>'}</div></div>
      <div class="info-row"><div class="k">Kilometri</div><div class="v">${num(s.kmRate) ? money(s.kmRate) + ' / km' : '<span class="muted">—</span>'}</div></div>
    </div><div class="btn-row"><button class="btn" data-action="edit-quote-settings">${icon('edit')} Ndrysho</button></div>`);

  body += section('Katalogu i artikujve', `<div class="card info">
      <div class="info-row"><div class="k">Artikuj</div><div class="v">${(s.catalog || []).length ? pl(s.catalog.length, 'artikull', 'artikuj') + ' me çmime' : '<span class="muted">Bosh — shto artikujt që shet shpesh</span>'}</div></div>
    </div><div class="btn-row"><button class="btn" data-action="go" data-to="#/catalog">${icon('list')} Hap katalogun</button></div>`);

  body += section('Lokacioni dhe navigimi', `<div class="card info">
      <div class="info-row"><div class="k">Baza ime</div><div class="v">${hasGeo(s.baseGeo) ? esc(fmtGeo(s.baseGeo)) : '<span class="muted">Pa vendosur — km nuk llogariten</span>'}</div></div>
      <div class="info-row"><div class="k">Navigo me</div><div class="v">${s.navApp === 'waze' ? 'Waze' : 'Google Maps'}</div></div>
    </div><div class="btn-row"><button class="btn" data-action="edit-loc-settings">${icon('pin')} Ndrysho</button></div>`);

  body += section('Siguria', `<div class="card info">
      <div class="info-row"><div class="k">PIN</div><div class="v">${s.pinHash ? '<span style="color:var(--ok)">Aktiv</span> — kyçet pas 1 minute jashtë app-it' : '<span class="muted">Joaktiv</span>'}</div></div>
      ${s.pinHash && NATIVE ? `<div class="info-row"><div class="k">Gjurmë gishti</div><div class="v">${s.pinBio ? '<span style="color:var(--ok)">Aktive</span>' : '<span class="muted">Joaktive</span>'}</div></div>` : ''}
    </div><div class="btn-row">${s.pinHash ? `<button class="btn" data-action="pin-set">${icon('lock')} Ndrysho PIN</button><button class="btn" data-action="pin-remove">Hiq PIN</button>
      ${NATIVE ? `<button class="btn" data-action="pin-bio">${icon('fingerprint')} ${s.pinBio ? 'Çaktivizo gjurmën' : 'Gjurmë gishti'}</button>` : ''}` : `<button class="btn primary" data-action="pin-set">${icon('lock')} Vendos PIN</button>`}</div>
    ${s.pinHash ? '<div class="muted" style="margin-top:6px">Nëse e harron PIN-in, rikthimi bëhet vetëm duke riinstaluar app-in dhe duke rikthyer backup-in nga Documents/Atlas.</div>' : ''}`);

  body += section('Eksport për kontabilistin', `<div class="card pad"><div class="muted">Arkëtimet dhe shpenzimet e një muaji ose viti në një skedar që hapet në Excel.</div>
    <div class="btn-row"><button class="btn" data-action="export">${icon('download')} Eksporto CSV</button></div></div>`);

  body += section('WhatsApp për punë', `<div class="card info">
      <div class="info-row"><div class="k">Dërgo me</div><div class="v">${s.waApp === 'ask' ? 'Pyet çdo herë' : s.waApp === 'com.whatsapp.w4b' ? 'WhatsApp Business' : s.waApp === 'com.whatsapp' ? 'WhatsApp' : s.waApp ? esc(s.waApp) : '<span class="muted">Pa zgjedhur — pyet herën e parë</span>'}</div></div>
    </div><div class="btn-row"><button class="btn" data-action="wa-app">${icon('whatsapp')} Ndrysho</button></div>`);

  body += section('Njoftimet', `<div class="card info">
      <div class="info-row"><div class="k">Përmbledhja ditore</div><div class="v">${s.notifEnabled ? 'Aktive, çdo ditë në orën <b>' + esc(s.notifHour) + '</b>' : '<span class="muted">Joaktive</span>'}</div></div>
      <div class="info-row"><div class="k">Përmban</div><div class="v">Punët e sotme, punët e pambyllura, pagesat, servisi 3 ditë para, kredia e ulët</div></div>
      <div class="info-row"><div class="k">Kontrolli i ditës</div><div class="v">${s.dayCheck === false ? '<span class="muted">Joaktiv</span>' : 'Çdo ditë në orën <b>' + esc(s.dayCheckHour || '19:00') + '</b>'}</div></div>
    </div><div class="btn-row"><button class="btn" data-action="edit-notif">${icon('edit')} Ndrysho</button>
      ${NATIVE ? '<button class="btn" data-action="notif-test">Provo tani</button>' : ''}</div>
      ${NATIVE ? '' : '<div class="muted" style="margin-top:6px">Njoftimet punojnë vetëm në aplikacionin APK.</div>'}`);

  body += section('Backup', `<div class="card pad">
      <div style="font-size:14px">${lb ? `Backup-i i fundit: <b>${fmtDate(isoDate(lb), true)}</b>, ora ${String(lb.getHours()).padStart(2, '0')}:${String(lb.getMinutes()).padStart(2, '0')}` : '<b style="color:var(--warn)">Nuk ke bërë asnjë backup.</b>'}</div>
      <div class="muted" style="margin-top:4px">${counts}</div>
      <div class="btn-row">
        <button class="btn primary" data-action="backup-share">${icon('share')} Ruaj / Dërgo</button>
        ${NATIVE ? '' : `<button class="btn" data-action="backup-download">${icon('download')} Shkarko</button>`}
      </div>
      <div class="btn-row"><button class="btn" data-action="restore">${icon('upload')} Rikthe nga backup</button></div>
      ${NATIVE ? `<div class="auto-bk"><b>Backup automatik</b> ${s.autoBackup === false ? '<span class="muted">— joaktiv</span>' : `— çdo ditë te <b>Documents/Atlas</b>, mbahen 2 kopjet e fundit.
        ${s.autoBackupLast ? `<br>I fundit: ${esc(fmtDate(isoDate(new Date(s.autoBackupLast)), true))}` : ''}`}
        ${s.autoBackupErr ? `<br><span style="color:var(--bad)">Gabim: ${esc(s.autoBackupErr)}</span>` : ''}
        <div class="btn-row"><button class="btn sm" data-action="auto-backup-now">${icon('shield')} Bëj tani</button>
        <button class="btn sm" data-action="auto-backup-toggle">${s.autoBackup === false ? 'Aktivizo' : 'Çaktivizo'}</button></div></div>` : ''}
      <div class="muted" style="margin-top:10px">"Ruaj / Dërgo" të lejon ta ruash në Google Drive, ta dërgosh në WhatsApp ose email. Rikthimi zëvendëson të gjitha të dhënat aktuale.</div>
    </div>`);

  const persistTxt = NATIVE ? '<span style="color:var(--ok)">Të dhënat ruhen brenda app-it Atlas.</span>'
    : persisted === true ? '<span style="color:var(--ok)">E mbrojtur. Android nuk i fshin vetë.</span>'
    : persisted === false ? '<span style="color:var(--warn)">Jo e garantuar. Instaloje në ekranin kryesor dhe bëj backup rregullisht.</span>'
      : '<span class="muted">Duke kontrolluar…</span>';
  body += section('Ruajtja në telefon', `<div class="card pad"><div style="font-size:14px">${persistTxt}</div>
      ${installPrompt ? `<div class="btn-row"><button class="btn primary" data-action="install">${icon('install')} Instalo në telefon</button></div>` : ''}
      <div class="muted" style="margin-top:8px">${NATIVE
        ? 'Fshihen vetëm nëse çinstalon Atlas ose bën "Clear data" te Atlas. Përditësimet e APK-së nuk i prekin.'
        : 'Të dhënat ruhen vetëm në këtë telefon, brenda Chrome. Mos bëj "Clear data" te Chrome pa pasur backup.'}</div></div>`);

  body += section('Zona e rrezikshme', `<div class="card pad"><button class="btn danger block" data-action="wipe">${icon('trash')} Fshi të gjitha të dhënat</button></div>`);
  body += `<div class="version">Atlas ${APP_VERSION}</div>`;

  return { title: 'Cilësimet', back: '#/home', body };
}

function notFound(what, back) {
  return { title: what, back, body: emptyState('alert', `${what} nuk u gjet`, 'Mund të jetë fshirë.', null) };
}

/* ═══════════════ Sheets (forma) ═══════════════ */
const sheets = [];

function openSheetEl(el) {
  $$('.toast').forEach((t) => t.remove());
  document.body.appendChild(el);
  sheets.push(el);
  history.pushState({ sheet: sheets.length }, '');
  document.body.style.overflow = 'hidden';
}
let afterClose = null;
function closeSheet(after) {
  if (!sheets.length) { if (after) after(); return; }
  afterClose = after || null;
  history.back();
}
function onPopState() {
  if (sheets.length) {
    const el = sheets.pop();
    el.remove();
    if (!sheets.length) document.body.style.overflow = '';
    const fn = afterClose;
    afterClose = null;
    if (fn) Promise.resolve().then(fn).catch((err) => toast('Gabim: ' + err.message));
  }
}

function fieldHtml(f, v) {
  const val = v ?? f.default ?? '';
  const id = 'f_' + f.name;
  const req = f.required ? ' <span class="req">*</span>' : '';
  let input;
  if (f.type === 'select') {
    input = `<select id="${id}" name="${f.name}">${f.options.map(([k, l]) => `<option value="${esc(k)}"${String(val) === String(k) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  } else if (f.type === 'filetext') {
    return `<div class="field" data-field="${f.name}"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${f.name}" type="file" accept=".csv,.txt,text/plain,text/csv" data-filetext></div>`;
  } else if (f.type === 'geo') {
    input = `<div class="geo-in"><input id="${id}" name="${f.name}" type="text" value="${esc(val)}" placeholder="Ngjit linkun, koordinatat ose Plus Code" autocomplete="off">
      <button type="button" class="btn sm" data-action="geo-gps" data-in-sheet data-for="${id}">${icon('pin')} Ku jam</button></div>`;
    return `<div class="field" data-field="${f.name}"><label for="${id}">${esc(f.label)}</label>${input}<div class="hint">${esc(f.hint || '"Ku jam" ruan pikën GPS kur je te klienti. Ose ngjit linkun nga Google Maps / WhatsApp.')}</div></div>`;
  } else if (f.type === 'textarea') {
    input = `<textarea id="${id}" name="${f.name}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}">${esc(val)}</textarea>`;
  } else {
    const t = f.type === 'number' ? 'text' : (f.type || 'text');
    const mode = f.type === 'number' ? ' inputmode="decimal"' : f.type === 'tel' ? ' inputmode="tel"' : '';
    const shown = f.type === 'number' && val !== '' ? String(val).replace('.', ',') : val;
    input = `<input id="${id}" name="${f.name}" type="${t}"${mode} value="${esc(shown)}" placeholder="${esc(f.placeholder || '')}" autocomplete="off"${f.type === 'text' || !f.type ? ' autocapitalize="sentences"' : ''}${f.list ? ` list="${id}_dl"` : ''}>${f.list ? `<datalist id="${id}_dl"></datalist>` : ''}`;
  }
  return `<div class="field" data-field="${f.name}"><label for="${id}">${esc(f.label)}${req}</label>${input}${f.hint ? `<div class="hint">${esc(f.hint)}</div>` : ''}</div>`;
}

/* Forma e përgjithshme. fields: [{name,label,type,required,options,group,row}] */
function openForm({ title, fields, values = {}, onSave, onChange, saveLabel = 'Ruaj' }) {
  let html = '';
  let i = 0;
  while (i < fields.length) {
    const f = fields[i];
    if (f.group) html += `<div class="form-group-title">${esc(f.group)}</div>`;
    if (f.row && fields[i + 1]) {
      html += `<div class="field-row">${fieldHtml(f, values[f.name])}${fieldHtml(fields[i + 1], values[fields[i + 1].name])}</div>`;
      i += 2;
    } else {
      html += fieldHtml(f, values[f.name]);
      i += 1;
    }
  }
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}">
    <div class="sheet-head"><button class="btn ghost" type="button" data-close>Anulo</button><h2>${esc(title)}</h2><button class="btn primary" type="button" data-save>${esc(saveLabel)}</button></div>
    <form class="sheet-body" novalidate>${html}</form></div>`;
  const form = $('form', wrap);
  const collect = () => {
    const out = {};
    for (const f of fields) {
      const el = form.elements[f.name];
      if (!el) continue;
      let v = el.value.trim();
      if (f.type === 'number') v = v === '' ? '' : num(v);
      out[f.name] = v;
    }
    return out;
  };
  const doSave = async () => {
    const vals = collect();
    let bad = null;
    for (const f of fields) {
      const box = form.querySelector(`[data-field="${f.name}"]`);
      box?.classList.remove('err');
      if (box && !box.hidden && f.required && (vals[f.name] === '' || vals[f.name] == null || (f.type === 'number' && !(vals[f.name] > 0)))) {
        box.classList.add('err');
        bad = bad || form.elements[f.name];
      }
    }
    if (bad) { bad.focus(); toast('Plotëso fushat e detyrueshme'); return; }
    const btn = $('[data-save]', wrap);
    btn.disabled = true;
    try {
      const after = await onSave(vals);
      if (after !== false) closeSheet(typeof after === 'function' ? after : render);
    } catch (e) {
      console.error(e);
      toast('Gabim gjatë ruajtjes: ' + e.message);
    } finally { btn.disabled = false; }
  };
  $('[data-close]', wrap).onclick = closeSheet;
  $('[data-save]', wrap).onclick = doSave;
  form.onsubmit = (e) => { e.preventDefault(); doSave(); };
  if (onChange) { form.addEventListener('change', () => onChange(form)); onChange(form); }
  openSheetEl(wrap);
  setTimeout(() => { const first = form.querySelector('input:not([type=hidden]),textarea'); if (first && !values[first.name]) first.focus({ preventScroll: true }); }, 250);
  return form;
}

function setVisible(form, name, show) { const b = form.querySelector(`[data-field="${name}"]`); if (b) b.hidden = !show; }

/* Bottom action sheet */
function actionSheet(head, body, items) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="action-sheet"><div class="grip"></div><div class="as-head">${head}</div>${body ? `<div class="as-body">${body}</div>` : ''}
    <div>${items.map((it, i) => `<button class="as-item${it.danger ? ' danger' : ''}" data-i="${i}">${icon(it.icon)}${esc(it.label)}</button>`).join('')}</div></div>`;
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap) { closeSheet(); return; }
    const b = e.target.closest('[data-i]');
    if (!b) return;
    const it = items[+b.dataset.i];
    closeSheet(() => it.run());
  });
  openSheetEl(wrap);
}

/* Dialog konfirmimi */
function confirmDialog(title, text, okLabel = 'Po', danger = false) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'dialog-wrap';
    wrap.innerHTML = `<div class="dialog" role="alertdialog"><div class="d-body"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>
      <div class="d-foot"><button class="btn" data-no>Anulo</button><button class="btn ${danger ? 'primary" style="background:var(--bad);border-color:var(--bad)' : 'primary'}" data-yes>${esc(okLabel)}</button></div></div>`;
    const done = (v) => { wrap.remove(); resolve(v); };
    $('[data-no]', wrap).onclick = () => done(false);
    $('[data-yes]', wrap).onclick = () => done(true);
    wrap.onclick = (e) => { if (e.target === wrap) done(false); };
    document.body.appendChild(wrap);
  });
}

/* Toast */
let toastTimer;
function toast(msg, actionLabel, onAction) {
  $$('.toast').forEach((t) => t.remove());
  clearTimeout(toastTimer);
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button>${esc(actionLabel)}</button>` : ''}`;
  if (actionLabel) $('button', t).onclick = () => { t.remove(); onAction(); };
  document.body.appendChild(t);
  toastTimer = setTimeout(() => t.remove(), actionLabel ? 6000 : 2800);
}

/* ═══════════════ Klientët: forma & fshirja ═══════════════ */
function customerForm(c) {
  openForm({
    title: c ? 'Ndrysho klientin' : 'Klient i ri',
    values: c ? { ...c, geo: locsOf(c)[0] ? (fmtGeo(locsOf(c)[0]) || locsOf(c)[0].url) : '', creditOn: c.creditOn ? '1' : '0', creditMin: num(c.creditMin) || '' } : { creditOn: '0' },
    fields: [
      { name: 'name', label: 'Emri / Kompania', required: true, placeholder: 'p.sh. Fabrika Elbasan' },
      { name: 'contact', label: 'Personi i kontaktit', placeholder: 'p.sh. Arben Hoxha' },
      { name: 'phone', label: 'Telefoni', type: 'tel', placeholder: '069 123 4567', row: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'address', label: 'Adresa (del te PDF-të)', placeholder: 'Qyteti, rruga' },
      { name: 'geo', label: 'Lokacioni kryesor (për navigim dhe km)', type: 'geo' },
      { name: 'nipt', label: 'NIPT' },
      { name: 'creditOn', label: 'Kredi e parapaguar', type: 'select', options: [['0', 'Jo'], ['1', 'Po — paguan përpara, zbres shërbimet']], row: true },
      { name: 'creditMin', label: `Paralajmëro kur bie nën (${S.settings.currency})`, type: 'number', placeholder: '0' },
      { name: 'notes', label: 'Shënime', type: 'textarea' },
    ],
    onChange: (form) => setVisible(form, 'creditMin', form.elements.creditOn.value === '1'),
    onSave: async (v) => {
      const g = await parseGeo(v.geo);
      if (g === undefined) { toast('Lokacioni nuk u kuptua. Ngjit linkun, koordinatat ose Plus Code.'); return false; }
      delete v.geo;
      v.creditOn = v.creditOn === '1';
      v.creditMin = num(v.creditMin);
      const obj = Object.assign(c ? { ...c } : {}, v);
      obj.locations = locsOf(obj).slice();
      if (g) {
        const main = obj.locations[0];
        const loc = { id: main?.id || uid(), name: main?.name || 'Kryesor', lat: g.lat, lng: g.lng, url: g.url || '' };
        if (main) obj.locations[0] = loc; else obj.locations.push(loc);
      } else if (obj.locations.length) obj.locations.shift();
      const saved = await save('customers', obj);
      toast(c ? 'Klienti u ruajt' : 'Klienti u shtua');
      return () => { if (c) render(); else location.hash = `#/customer/${saved.id}`; };
    },
  });
}

async function deleteCustomer(id) {
  const c = getC(id);
  if (!c) return;
  const jobs = S.jobs.filter((j) => j.customerId === id);
  const pays = S.payments.filter((p) => p.customerId === id);
  const quotes = S.quotes.filter((q) => q.customerId === id);
  const linked = [jobs.length && pl(jobs.length, 'punë', 'punë'), pays.length && pl(pays.length, 'pagesë', 'pagesa'), quotes.length && pl(quotes.length, 'ofertë', 'oferta')].filter(Boolean);
  const ok = await confirmDialog('Fshi klientin?', `"${c.name}" do fshihet${linked.length ? ' bashkë me ' + linked.join(', ') : ''}.`, 'Fshi', true);
  if (!ok) return;
  await removeRecords([
    { store: 'customers', obj: c },
    ...jobs.map((obj) => ({ store: 'jobs', obj })),
    ...pays.map((obj) => ({ store: 'payments', obj })),
    ...quotes.map((obj) => ({ store: 'quotes', obj })),
  ], 'Klienti u fshi', '#/customers');
}

/* ═══════════════ Punët: forma & veprime ═══════════════ */
function jobForm(j, preset = {}) {
  const vals = j ? { ...j, customerId: j.customerId ?? '', qty: jobQty(j), unit: j.unit || 'copë' } : { status: 'planned', date: todayISO(), qty: 1, unit: 'copë', ...preset };
  openForm({
    title: j ? 'Ndrysho punën' : 'Punë e re',
    values: vals,
    fields: [
      { name: 'title', label: 'Titulli i punës', required: true, placeholder: 'p.sh. Riparim PLC linja 3' },
      { name: 'customerId', label: 'Klienti', type: 'select', options: customerOptions() },
      { name: 'date', label: 'Data', type: 'date', row: true },
      { name: 'status', label: 'Statusi', type: 'select', options: Object.entries(JOB_STATUS).map(([k, s]) => [k, s.label]) },
      { name: 'qty', label: 'Sasia', type: 'number', placeholder: '1', row: true },
      { name: 'unit', label: 'Njësia', placeholder: 'copë, orë, m…' },
      { name: 'price', label: `Çmimi për njësi (${S.settings.currency})`, type: 'number', placeholder: '0,00' },
      { name: 'hours', label: 'Orë pune', type: 'number', placeholder: '0', row: true },
      { name: 'km', label: 'Kilometra', type: 'number', placeholder: '0', hint: ' ' },
      { name: 'locId', label: 'Lokacioni i punës', type: 'select', options: [['', '—']] },
      { name: 'machine', label: 'Makineria / pajisja', placeholder: 'p.sh. Biesse Akron 1400', list: true, hint: 'Ruhet te makineritë e klientit, me historikun e ndërhyrjeve' },
      { name: 'address', label: 'Adresa e punës' },
      { name: 'description', label: 'Problemi / çfarë kërkoi klienti', type: 'textarea', placeholder: 'p.sh. Inverteri jep alarm OC1' },
      { name: 'workDone', label: 'Puna e kryer (del te raporti)', type: 'textarea', placeholder: 'p.sh. U zëvendësua moduli IGBT, u testua me ngarkesë' },
      { name: 'parts', label: 'Pjesët e përdorura (një për rresht)', type: 'textarea', placeholder: '2 × Sensor induktiv M18\n1 × Rele 24VDC' },
      { name: 'notes', label: 'Shënime private (nuk dalin te klienti)', type: 'textarea', placeholder: 'Vërejtje vetëm për ty…' },
    ],
    onChange: (form) => {
      const e = form.elements;
      const dl = form.querySelector('#f_machine_dl');
      const cid = e.customerId.value ? Number(e.customerId.value) : null;
      const cust = getC(cid);
      if (dl && dl.dataset.cid !== String(cid)) {
        dl.innerHTML = machinesOf(cust).map((m) => `<option value="${esc(m.name)}">`).join('');
        dl.dataset.cid = String(cid);
        const keep = e.locId.value || (j && j.locId) || '';
        e.locId.innerHTML = locsOf(cust).map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
        if (locsOf(cust).some((l) => l.id === keep)) e.locId.value = keep;
      }
      setVisible(form, 'locId', locsOf(cust).length > 1);
      // Km vajtje-ardhje nga baza jote deri te klienti (vetëm nëse s'i ke shkruar vetë)
      const mach = machinesOf(cust).find((m) => normName(m.name) === normName(e.machine.value));
      if (mach && mach.locId && e.locId.dataset.mach !== mach.id && findLoc(cust, mach.locId)) { e.locId.value = mach.locId; e.locId.dataset.mach = mach.id; }
      const loc = findLoc(cust, e.locId.value) || locsOf(cust)[0];
      const auto = roundTripKm(S.settings.baseGeo, loc);
      if (auto && (e.km.value === '' || e.km.value === e.km.dataset.auto)) { e.km.value = String(auto); e.km.dataset.auto = String(auto); }
      const hr = j && j.hourRate != null ? num(j.hourRate) : num(S.settings.hourRate);
      const kr = j && j.kmRate != null ? num(j.kmRate) : num(S.settings.kmRate);
      const parts = [];
      const base = (num(e.qty.value) || 1) * num(e.price.value);
      if (base) parts.push(money(r2(base)));
      if (num(e.hours.value) && hr) parts.push(`${fmtNum(e.hours.value).replace(/,00$/, '')} orë × ${money(hr)}`);
      if (num(e.km.value) && kr) parts.push(`${fmtNum(e.km.value).replace(/,00$/, '')} km × ${money(kr)}`);
      const total = r2(base + num(e.hours.value) * hr + num(e.km.value) * kr);
      const h = form.querySelector('[data-field="km"] .hint');
      if (h) h.innerHTML = total ? `${parts.length > 1 ? esc(parts.join(' + ')) + ' = ' : 'Totali: '}<b>${money(total)}</b>`
        : (!hr && !kr ? 'Tarifat e orës dhe km i vendos te Cilësimet' : '&nbsp;');
      if (h && e.km.dataset.auto && e.km.value === e.km.dataset.auto) h.innerHTML += ` <span class="muted">· km të llogaritura (~)</span>`;
    },
    onSave: async (v) => {
      const obj = Object.assign(j ? { ...j } : {}, v, { customerId: v.customerId ? Number(v.customerId) : null, price: v.price === '' ? 0 : v.price, qty: v.qty === '' || !(v.qty > 0) ? 1 : v.qty, hours: num(v.hours), km: num(v.km) });
      // Tarifat ruhen te puna, që ndryshimi i tyre më vonë të mos prekë punët e vjetra
      if (obj.hourRate == null) obj.hourRate = num(S.settings.hourRate);
      if (obj.kmRate == null) obj.kmRate = num(S.settings.kmRate);
      if (obj.status === 'done' && !obj.doneDate) obj.doneDate = todayISO();
      if (obj.status !== 'done') obj.doneDate = '';
      if (!j && preset.quoteId) obj.quoteId = preset.quoteId;
      if (!j && preset.serviceOf) obj.serviceOf = preset.serviceOf;
      if (!locsOf(getC(obj.customerId)).some((l) => l.id === obj.locId)) obj.locId = '';
      obj.machineId = obj.customerId && String(obj.machine || '').trim() ? await ensureMachine(obj.customerId, obj.machine) : '';
      const saved = await save('jobs', obj);
      if (obj.status === 'done' && (!j || j.status !== 'done') && obj.serviceOf) await completeService(obj.serviceOf, obj.doneDate);
      const bill = obj.status === 'done' && (!j || j.status !== 'done') ? await autoBillJob(saved) : null;
      if (bill && bill.linked) toast(`Puna u mbyll · u lidh me pagesën ekzistuese prej ${money(bill.amount)}`);
      else if (bill) toast(bill.credit ? `Puna u mbyll · ${money(bill.amount)} u zbritën nga kredia` : `Puna u mbyll · ${money(bill.amount)} në pritje pagese`);
      else toast(j ? 'Puna u ruajt' : 'Puna u shtua');
      return () => { if (j) render(); else location.hash = `#/job/${saved.id}`; };
    },
  });
}

/* Kur puna mbyllet, vlera e pafaturuar bëhet pagesë "Pa paguar" (në pritje). */
async function autoBillJob(j) {
  if (!j || j.status !== 'done') return null;
  let rest = r2(jobTotal(j) - jobBilled(j.id));
  if (!(rest > 0)) return null;
  const c = getC(j.customerId);
  if (c && c.creditOn) {
    const take = Math.min(rest, Math.max(0, creditBalance(c)));
    if (take > 0) {
      c.creditLog = creditUses(c);
      c.creditLog.push({ id: uid(), date: todayISO(), desc: j.title, hours: num(j.hours), amount: r2(take), jobId: j.id });
      await save('customers', c);
      rest = r2(rest - take);
      if (!(rest > 0)) return { credit: true, amount: r2(take), balance: creditBalance(c) };
    }
  }
  const same = S.payments.find((p) => isIncome(p) && !p.jobId && !p.subId && !p.creditTopup && p.customerId === j.customerId
    && Math.abs(num(p.amount) - rest) < 0.01 && (!p.quoteId || p.quoteId === j.quoteId));
  if (same) {
    same.jobId = j.id;
    await save('payments', same);
    return { linked: true, amount: rest, id: same.id };
  }
  return save('payments', {
    type: 'income', customerId: j.customerId ?? null, jobId: j.id, quoteId: j.quoteId || undefined,
    amount: rest, description: j.title, date: todayISO(), dueDate: addDays(todayISO(), 15),
    method: 'cash', status: 'pending', paid: [], auto: true,
  });
}
async function setJobStatus(id, status) {
  const j = getJ(id);
  if (!j || j.status === status) return;
  j.status = status;
  j.doneDate = status === 'done' ? (j.doneDate || todayISO()) : '';
  await save('jobs', j);
  if (status === 'done' && j.serviceOf) await completeService(j.serviceOf, j.doneDate);
  render();
  const bill = status === 'done' ? await autoBillJob(j) : null;
  if (bill && bill.linked) {
    render();
    toast(`Puna u mbyll · u lidh me pagesën ekzistuese prej ${money(bill.amount)}`, 'Hap', () => openPayment(bill.id));
  } else if (bill && bill.credit) {
    render();
    toast(`Puna u mbyll · ${money(bill.amount)} u zbritën nga kredia (mbetet ${money(bill.balance)})`);
  } else if (bill) {
    render();
    toast(`Puna u mbyll · ${money(bill.amount)} në pritje pagese`, 'Hap', () => openPayment(bill.id));
  } else {
    toast('Statusi: ' + JOB_STATUS[status].label);
  }
}

async function deleteJob(id) {
  const j = getJ(id);
  if (!j) return;
  const ok = await confirmDialog('Fshi punën?', `"${j.title}" do fshihet. Pagesat e lidhura mbeten.`, 'Fshi', true);
  if (!ok) return;
  await removeRecords([{ store: 'jobs', obj: j }], 'Puna u fshi', j.customerId ? `#/customer/${j.customerId}` : '#/jobs');
}

/* ═══════════════ Pagesat: forma & veprime ═══════════════ */
function jobOptions(customerId) {
  const list = S.jobs.filter((j) => !customerId || j.customerId === customerId).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return [['', '— Pa punë —'], ...list.map((j) => [String(j.id), j.title + (customerId ? '' : (cName(j.customerId) ? ' — ' + cName(j.customerId) : ''))])];
}

function paymentForm(p, preset = {}) {
  let vals;
  if (p) {
    vals = { ...p, customerId: p.customerId ?? '', jobId: p.jobId ?? '', status: isIncome(p) ? payState(p) : 'paid', paidAmount: paidOf(p) };
  } else {
    vals = { type: 'income', status: 'pending', date: todayISO(), dueDate: addDays(todayISO(), 15), method: 'cash', ...preset };
    if (preset.jobId) {
      const j = getJ(preset.jobId);
      if (j && vals.type === 'expense') { vals.customerId = j.customerId ?? ''; vals.status = 'paid'; }
      else if (j) {
        vals.customerId = j.customerId ?? '';
        vals.description = j.title;
        const rem = jobTotal(j) - jobBilled(j.id);
        if (rem > 0) vals.amount = Math.round(rem * 100) / 100;
      }
    }
  }
  const startCustomer = vals.customerId ? Number(vals.customerId) : null;
  openForm({
    title: p ? 'Ndrysho pagesën' : 'Pagesë e re',
    values: vals,
    fields: [
      { name: 'type', label: 'Lloji', type: 'select', options: [['income', 'Hyrje — më paguan klienti'], ['expense', 'Shpenzim — paguaj unë']] },
      { name: 'amount', label: `Shuma (${S.settings.currency})`, type: 'number', required: true, placeholder: '0,00' },
      { name: 'description', label: 'Përshkrimi', placeholder: 'p.sh. Riparim inverteri / Blerje sensorësh' },
      { name: 'category', label: 'Kategoria e shpenzimit', type: 'select', options: Object.entries(EXP_CATS) },
      { name: 'customerId', label: 'Klienti', type: 'select', options: customerOptions() },
      { name: 'jobId', label: 'Puna', type: 'select', options: jobOptions(startCustomer) },
      { name: 'status', label: 'Statusi', type: 'select', options: [['pending', 'Pa paguar'], ['partial', 'Paguar pjesërisht'], ['paid', 'Paguar plotësisht']], row: true },
      { name: 'method', label: 'Mënyra', type: 'select', options: [['cash', 'Cash'], ['bank', 'Bankë'], ['other', 'Tjetër']] },
      { name: 'paidAmount', label: `Shuma e arkëtuar deri tani (${S.settings.currency})`, type: 'number', placeholder: '0,00', hint: ' ' },
      { name: 'date', label: 'Data', type: 'date', row: true },
      { name: 'dueDate', label: 'Afati i pagesës', type: 'date' },
      { name: 'notes', label: 'Shënime', type: 'textarea', rows: 2 },
    ],
    onChange: (form) => {
      const income = form.elements.type.value === 'income';
      const st = form.elements.status.value;
      setVisible(form, 'status', income);
      setVisible(form, 'category', !income);
      setVisible(form, 'paidAmount', income && st === 'partial');
      setVisible(form, 'dueDate', income && st !== 'paid');
      const h = form.querySelector('[data-field="paidAmount"] .hint');
      if (h) {
        const rest = r2(num(form.elements.amount.value) - num(form.elements.paidAmount.value));
        h.innerHTML = num(form.elements.paidAmount.value) > 0 ? `Mbetet për t'u paguar: <b>${money(Math.max(0, rest))}</b>` : '&nbsp;';
      }
      // Lista e punëve ndjek klientin e zgjedhur
      const cid = form.elements.customerId.value ? Number(form.elements.customerId.value) : null;
      const sel = form.elements.jobId;
      if (sel.dataset.cid !== String(cid)) {
        const keep = sel.value;
        sel.innerHTML = jobOptions(cid).map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join('');
        sel.value = [...sel.options].some((o) => o.value === keep) ? keep : '';
        sel.dataset.cid = String(cid);
      }
      if (sel.value && !cid) {
        const j = getJ(Number(sel.value));
        if (j?.customerId) form.elements.customerId.value = String(j.customerId);
      }
    },
    onSave: async (v) => {
      const obj = Object.assign(p ? { ...p } : {}, v, {
        customerId: v.customerId ? Number(v.customerId) : null,
        jobId: v.jobId ? Number(v.jobId) : null,
      });
      if (!p && preset.quoteId) obj.quoteId = preset.quoteId;
      if (obj.type !== 'expense') delete obj.category;
      const paidAmount = num(obj.paidAmount);
      delete obj.paidAmount;
      if (obj.type === 'expense') {
        obj.status = 'paid'; obj.dueDate = ''; obj.paid = []; obj.category = obj.category || 'other';
      } else {
        const amount = num(obj.amount);
        let target = obj.status === 'paid' ? amount : obj.status === 'partial' ? paidAmount : 0;
        if (obj.status === 'partial' && !(target > 0 && target < amount)) {
          toast(target >= amount ? 'Shuma e arkëtuar është sa e gjithë pagesa — zgjidh "Paguar plotësisht"' : 'Shkruaj sa ka paguar klienti');
          return false;
        }
        const list = p ? payList(p).map((x) => ({ ...x })) : [];
        const cur = r2(sum(list, 'amount'));
        const when = p ? todayISO() : (obj.date || todayISO());
        target = r2(target);
        if (target > cur) list.push({ date: when, amount: r2(target - cur) });
        obj.paid = target === cur ? list : target > cur ? list : (target > 0 ? [{ date: when, amount: target }] : []);
        syncPay(obj);
      }
      await save('payments', obj);
      toast(p ? 'Pagesa u ruajt' : 'Pagesa u shtua');
      return render;
    },
  });
}

function openPayment(id) {
  const p = getP(id);
  if (!p) return;
  const income = isIncome(p);
  const c = getC(p.customerId);
  const j = p.jobId ? getJ(p.jobId) : null;
  const status = payBadge(p);
  const st = payState(p);
  const methods = { cash: 'Cash', bank: 'Bankë', other: 'Tjetër' };
  const rows = [
    ['Klienti', c?.name], ['Puna', j?.title], ['Data', p.date ? fmtDate(p.date, true) : ''],
    ['Arkëtuar', income && paidOf(p) > 0 ? money(paidOf(p)) : ''],
    ['Mbetur', income && st === 'partial' ? money(dueOf(p)) : ''],
    ['Afati', income && st !== 'paid' && p.dueDate ? fmtDate(p.dueDate, true) : ''],
    ['Kujtuar', income && p.remindedAt ? fmtDate(p.remindedAt, true) : ''],
    ['Arkëtimet', income && payList(p).length ? payList(p).map((x) => `${x.date ? fmtDate(x.date, true) : '—'}: ${money(x.amount)}`).join('\n') : ''],
    ['Mënyra', methods[p.method]], ['Shënime', p.notes],
  ].filter(([, v]) => v);
  const head = `<b>${esc(p.description || (income ? 'Pagesë' : 'Shpenzim'))}</b><span class="amount ${!income ? 'neg' : st === 'paid' ? 'pos' : 'warn'}">${income ? '' : '−'}${money(p.amount)}</span><div style="margin-top:6px">${status}</div>`;
  const body = rows.length ? `<div class="info" style="padding:0">${rows.map(([k, v]) => `<div class="info-row"><div class="k">${k}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>` : '';
  const items = [];
  if (income && st !== 'paid' && c?.phone) items.push({ icon: 'bell', label: 'Kujto klientin në WhatsApp', run: () => remindPayment(id) });
  if (income && st !== 'paid') items.push({ icon: 'wallet', label: 'Regjistro arkëtim (i pjesshëm)', run: () => receiveForm(id) });
  if (income && st !== 'paid') items.push({ icon: 'check', label: st === 'partial' ? `Paguar plotësisht sot (+${money(dueOf(p))})` : 'Shëno si të paguar sot', run: () => markPaid(id) });
  if (income && paidOf(p) > 0) items.push({ icon: 'close', label: 'Fshi arkëtimet (kthe në pa paguar)', run: () => markUnpaid(id) });
  items.push({ icon: 'edit', label: 'Ndrysho', run: () => paymentForm(getP(id)) });
  if (c) items.push({ icon: 'people', label: 'Hap klientin', run: () => { location.hash = `#/customer/${c.id}`; } });
  if (j) items.push({ icon: 'briefcase', label: 'Hap punën', run: () => { location.hash = `#/job/${j.id}`; } });
  items.push({ icon: 'trash', label: 'Fshi', danger: true, run: () => deletePayment(id) });
  actionSheet(head, body, items);
}

async function markPaid(id) {
  const p = getP(id);
  if (!p) return;
  const due = dueOf(p);
  syncPay(p);
  if (due > 0) p.paid.push({ date: todayISO(), amount: due });
  syncPay(p);
  await save('payments', p);
  render();
  toast(`${money(due)} u arkëtuan — pagesa u mbyll`);
}
async function remindPayment(id) {
  const p = getP(id);
  const c = p && getC(p.customerId);
  if (!p || !c?.phone) return;
  const today = todayISO();
  const desc = p.description || getJ(p.jobId)?.title || 'shërbimin';
  const when = !p.dueDate ? '' : p.dueDate < today ? `, me afat ${fmtDateNum(p.dueDate)} (ka kaluar ${pl(daysBetween(p.dueDate, today), 'ditë', 'ditë')})` : `, me afat ${fmtDateNum(p.dueDate)}`;
  const part = paidOf(p) > 0 ? ` (mbetja nga ${money(p.amount)})` : '';
  const firm = S.settings.companyName ? `\n${S.settings.companyName}` : '';
  const text = `Përshëndetje${c.contact ? ' ' + c.contact : ''},\nju kujtojmë me mirësjellje pagesën prej ${money(dueOf(p))}${part} për "${desc}"${when}.\nFaleminderit!${firm}`;
  if (await sendWhatsAppText(waNumber(c.phone), text)) {
    p.remindedAt = today;
    await save('payments', p);
    render();
  }
}
/* Regjistron një arkëtim të pjesshëm (p.sh. klienti pagoi gjysmën) */
function receiveForm(id) {
  const p = getP(id);
  if (!p) return;
  const due = dueOf(p);
  openForm({
    title: 'Arkëtim',
    saveLabel: 'Regjistro',
    values: { amount: due, date: todayISO() },
    fields: [
      { name: 'amount', label: `Sa pagoi klienti (${S.settings.currency})`, type: 'number', required: true, hint: `Mbetur për t'u paguar: ${money(due)} nga ${money(p.amount)}` },
      { name: 'date', label: 'Data e arkëtimit', type: 'date' },
    ],
    onSave: async (v) => {
      const a = r2(num(v.amount));
      if (!(a > 0)) { toast('Shkruaj shumën'); return false; }
      if (a > due) { toast(`Shuma është më e madhe se mbetja (${money(due)})`); return false; }
      syncPay(p);
      p.paid.push({ date: v.date || todayISO(), amount: a });
      syncPay(p);
      await save('payments', p);
      toast(dueOf(p) > 0 ? `U arkëtuan ${money(a)} · mbeten ${money(dueOf(p))}` : `U arkëtuan ${money(a)} — pagesa u mbyll`);
      return render;
    },
  });
}
async function markUnpaid(id) {
  const p = getP(id);
  if (!p) return;
  p.paid = [];
  syncPay(p);
  await save('payments', p);
  render();
  toast('U kthye në pa paguar');
}
async function deletePayment(id) {
  const p = getP(id);
  if (!p) return;
  const ok = await confirmDialog('Fshi pagesën?', `${p.description || 'Pagesa'} — ${money(p.amount)}`, 'Fshi', true);
  if (!ok) return;
  await removeRecords([{ store: 'payments', obj: p }], 'Pagesa u fshi');
}

/* ═══════════════ Ofertat: editori ═══════════════ */
function itemRowHtml(it = {}) {
  const units = UNITS.includes(it.unit) || !it.unit ? UNITS : [it.unit, ...UNITS];
  return `<div class="item-row">
    <div class="top"><textarea name="desc" rows="1" placeholder="Përshkrimi i artikullit / shërbimit" autocapitalize="sentences">${esc(it.desc || '')}</textarea>
      <button type="button" class="icon-btn" data-remove-item aria-label="Hiq rreshtin" style="width:38px;height:38px">${icon('close')}</button></div>
    <div class="grid">
      <div><div class="mini">Sasia</div><input name="qty" inputmode="decimal" value="${esc(it.qty != null ? String(it.qty).replace('.', ',') : '1')}"></div>
      <div><div class="mini">Njësia</div><input name="unit" list="unit-list" value="${esc(it.unit || 'copë')}"></div>
      <div><div class="mini">Çmimi (${esc(S.settings.currency)})</div><input name="price" inputmode="decimal" placeholder="0,00" value="${esc(it.price != null && it.price !== '' ? String(it.price).replace('.', ',') : '')}"></div>
    </div><div class="line-total"></div><input type="hidden" name="partId" value="${esc(it.partId || '')}"></div>`;
}

function quoteEditor(q, preset = {}) {
  const s = S.settings;
  const isNew = !q;
  const d = q ? JSON.parse(JSON.stringify(q)) : {
    customerId: preset.customerId || '', title: '', date: todayISO(), validDays: s.quoteValidDays || 30,
    items: [{ desc: '', qty: 1, unit: 'copë', price: '' }], discount: 0, vat: s.vat, notes: '', terms: s.quoteTerms, status: 'draft',
  };
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet"><div class="sheet-head"><button class="btn ghost" type="button" data-close>Anulo</button>
    <h2>${isNew ? 'Ofertë e re' : esc(q.number)}</h2><button class="btn primary" type="button" data-save>Ruaj</button></div>
    <form class="sheet-body" novalidate>
      <datalist id="unit-list">${UNITS.map((u) => `<option value="${u}">`).join('')}</datalist>
      ${fieldHtml({ name: 'customerId', label: 'Klienti', type: 'select', options: customerOptions() }, d.customerId ?? '')}
      ${fieldHtml({ name: 'title', label: 'Objekti i ofertës', placeholder: 'p.sh. Automatizim aspiratori' }, d.title)}
      <div class="field-row">${fieldHtml({ name: 'date', label: 'Data', type: 'date' }, d.date)}${fieldHtml({ name: 'validDays', label: 'E vlefshme (ditë)', type: 'number' }, d.validDays)}</div>
      <div class="form-group-title">Artikujt</div>
      <div id="items">${(d.items.length ? d.items : [{}]).map(itemRowHtml).join('')}</div>
      <div class="btn-row" style="margin-top:0"><button type="button" class="btn" data-add-item>${icon('plus')} Shto rresht</button>
        <button type="button" class="btn" data-cat-toggle>${icon('box')} Nga magazina</button></div>
      <div class="cat-picker" hidden><input type="search" data-cat-search placeholder="Kërko në katalog…" autocomplete="off"><div class="cat-list"></div></div>
      <div class="form-group-title">Totali</div>
      <div class="field-row">${fieldHtml({ name: 'discount', label: 'Zbritje (%)', type: 'number' }, d.discount)}${fieldHtml({ name: 'vat', label: 'TVSH (%)', type: 'number' }, d.vat)}</div>
      <div class="card totals" id="qtotals"></div>
      <div class="form-group-title">Tekste</div>
      ${fieldHtml({ name: 'notes', label: 'Shënime për klientin', type: 'textarea', rows: 2 }, d.notes)}
      ${fieldHtml({ name: 'terms', label: 'Kushtet', type: 'textarea', rows: 3 }, d.terms)}
      ${fieldHtml({ name: 'status', label: 'Statusi', type: 'select', options: Object.entries(QUOTE_STATUS).map(([k, x]) => [k, x.label]) }, d.status)}
    </form></div>`;
  const form = $('form', wrap);
  const itemsEl = $('#items', wrap);

  const readItems = () => $$('.item-row', itemsEl).map((r) => ({
    desc: $('[name=desc]', r).value.trim(),
    qty: num($('[name=qty]', r).value),
    unit: $('[name=unit]', r).value.trim(),
    price: num($('[name=price]', r).value),
    ...($('[name=partId]', r)?.value ? { partId: Number($('[name=partId]', r).value) } : {}),
  }));
  const refresh = () => {
    const items = readItems();
    $$('.item-row', itemsEl).forEach((r, i) => {
      const t = items[i].qty * items[i].price;
      $('.line-total', r).textContent = t ? money(t) : '';
    });
    const T = quoteTotals({ items, discount: num(form.elements.discount.value), vat: num(form.elements.vat.value) });
    $('#qtotals', wrap).innerHTML = `<div><span>Nëntotali</span><span>${money(T.sub)}</span></div>
      ${T.disc ? `<div><span>Zbritje</span><span>−${money(T.disc)}</span></div>` : ''}
      <div><span>TVSH</span><span>${money(T.vat)}</span></div><div class="grand"><span>Totali</span><span>${money(T.total)}</span></div>`;
  };
  const grow = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  const drawCat = (term) => {
    term = term.toLowerCase().trim();
    const stock = S.parts.filter((p) => match(term, p.name, p.code, p.brand))
      .sort((a, b) => (num(b.qty) > 0) - (num(a.qty) > 0) || (a.name || '').localeCompare(b.name || '')).slice(0, 40)
      .map((p) => ({ id: 'p:' + p.id, name: p.name, price: num(p.price) || num(p.cost), unit: p.unit, qty: num(p.qty), stock: true }));
    const cat = (S.settings.catalog || []).filter((x) => !term || (x.name || '').toLowerCase().includes(term))
      .sort((a, b) => (a.name || '').localeCompare(b.name || '')).slice(0, 30);
    const btn = (x) => `<button type="button" data-cat-pick="${esc(x.id)}"${x.stock && x.qty <= 0 ? ' class="out"' : ''}><span>${esc(x.name)}${x.stock ? `<em class="${x.qty <= 0 ? 'neg' : ''}">${x.qty > 0 ? 'gjendje ' + fmtQty(x.qty) : 's\'ka gjendje'}</em>` : ''}</span><small>${money(x.price)} / ${esc(x.unit || 'copë')}</small></button>`;
    $('.cat-list', wrap).innerHTML = (stock.length ? `<div class="cat-h">Magazina</div>${stock.map(btn).join('')}` : '')
      + (cat.length ? `<div class="cat-h">Katalogu (shërbime, çmime)</div>${cat.map(btn).join('')}` : '')
      || '<div class="empty-line">Asnjë rezultat</div>';
  };
  form.addEventListener('input', (e) => {
    if (e.target.matches('[data-cat-search]')) { drawCat(e.target.value); return; }
    if (e.target.name === 'desc') grow(e.target); refresh();
  });
  requestAnimationFrame(() => $$('textarea[name=desc]', itemsEl).forEach(grow));
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-add-item]')) {
      itemsEl.insertAdjacentHTML('beforeend', itemRowHtml({ qty: 1, unit: 'copë' }));
      const rows = $$('.item-row', itemsEl);
      $('[name=desc]', rows[rows.length - 1]).focus();
      refresh();
    }
    if (e.target.closest('[data-cat-toggle]')) {
      const cat = S.settings.catalog || [];
      if (!cat.length && !S.parts.length) { toast('Magazina dhe katalogu janë bosh — shto materiale te Magazina'); return; }
      const pk = $('.cat-picker', wrap);
      pk.hidden = !pk.hidden;
      if (!pk.hidden) { $('[data-cat-search]', pk).value = ''; drawCat(''); }
    }
    const pick = e.target.closest('[data-cat-pick]');
    if (pick) {
      const pid = pick.dataset.catPick.startsWith('p:') ? Number(pick.dataset.catPick.slice(2)) : null;
      const sp = pid ? getPart(pid) : null;
      const it = sp ? { name: sp.name, unit: sp.unit, price: num(sp.price) || num(sp.cost), partId: sp.id } : (S.settings.catalog || []).find((x) => String(x.id) === pick.dataset.catPick);
      if (it) {
        // Nëse rreshti i fundit është bosh, mbushet ai; përndryshe shtohet rresht i ri
        const rows = $$('.item-row', itemsEl);
        const last = rows[rows.length - 1];
        const empty = last && !$('[name=desc]', last).value.trim() && !$('[name=price]', last).value.trim();
        const html = itemRowHtml({ desc: it.name, qty: 1, unit: it.unit || 'copë', price: it.price, partId: it.partId });
        if (empty) last.outerHTML = html; else itemsEl.insertAdjacentHTML('beforeend', html);
        $$('textarea[name=desc]', itemsEl).forEach(grow);
        refresh();
        toast(sp ? `U shtua: ${it.name} · gjendje ${fmtQty(sp.qty)}` : `U shtua: ${it.name}`);
      }
    }
    const rm = e.target.closest('[data-remove-item]');
    if (rm) {
      const rows = $$('.item-row', itemsEl);
      if (rows.length > 1) rm.closest('.item-row').remove();
      else { $$('input', rows[0]).forEach((i) => { i.value = i.name === 'qty' ? '1' : i.name === 'unit' ? 'copë' : ''; }); }
      refresh();
    }
  });
  $('[data-close]', wrap).onclick = closeSheet;
  $('[data-save]', wrap).onclick = async () => {
    const items = readItems().filter((i) => i.desc || i.price);
    if (!items.length) { toast('Shto të paktën një artikull'); $('[name=desc]', itemsEl).focus(); return; }
    const missing = items.find((i) => !i.desc);
    if (missing) { toast('Çdo rresht duhet të ketë përshkrim'); return; }
    const el = form.elements;
    const obj = Object.assign(q ? { ...q } : {}, {
      customerId: el.customerId.value ? Number(el.customerId.value) : null,
      title: el.title.value.trim(), date: el.date.value || todayISO(), validDays: num(el.validDays.value),
      items, discount: num(el.discount.value), vat: num(el.vat.value),
      notes: el.notes.value.trim(), terms: el.terms.value.trim(), status: el.status.value,
    });
    const btn = $('[data-save]', wrap);
    btn.disabled = true;
    try {
      if (!obj.number) obj.number = await takeQuoteNumber();
      const saved = await save('quotes', obj);
      if (isNew) toast(`Oferta ${saved.number} u krijua`, 'Dërgo në WhatsApp', () => whatsappQuote(saved.id));
      else toast('Oferta u ruajt');
      closeSheet(() => { if (isNew) location.hash = `#/quote/${saved.id}`; else render(); });
    } catch (e) {
      toast('Gabim: ' + e.message);
    } finally { btn.disabled = false; }
  };
  refresh();
  openSheetEl(wrap);
}

async function setQuoteStatus(id, status) {
  const q = getQ(id);
  if (!q || q.status === status) return;
  q.status = status;
  await save('quotes', q);
  render();
  if (status === 'accepted' && !q.jobId) toast('Oferta u pranua', 'Kthe në punë', () => quoteToJob(id));
  else toast('Statusi: ' + QUOTE_STATUS[status].label);
}

let quoteToJobBusy = false;
async function quoteToJob(id) {
  const q = getQ(id);
  if (!q || quoteToJobBusy) return;
  if (q.jobId && getJ(q.jobId)) { location.hash = `#/job/${q.jobId}`; return; }
  quoteToJobBusy = true;
  try { await quoteToJobRun(q); } finally { quoteToJobBusy = false; }
}
async function quoteToJobRun(q) {
  const T = quoteTotals(q);
  const job = await save('jobs', {
    title: q.title || `Punë sipas ofertës ${q.number}`,
    customerId: q.customerId ?? null,
    date: todayISO(),
    status: 'planned',
    price: Math.round(T.total * 100) / 100,
    qty: 1,
    unit: 'shërbim',
    description: (q.items || []).map((i) => `• ${i.desc} (${fmtNum(i.qty).replace(/,00$/, '')} ${i.unit})`).join('\n'),
    quoteId: q.id,
  });
  // Materialet nga magazina: zbriten nga stoku dhe ndiqet garancia (çmimi është tashmë te oferta)
  const short = [];
  for (const it of (q.items || []).filter((x) => x.partId && num(x.qty) > 0)) {
    const p = getPart(it.partId);
    if (!p) continue;
    if (num(p.qty) < num(it.qty)) short.push(`${p.name} (ke ${fmtQty(p.qty)}, duhen ${fmtQty(it.qty)})`);
    job.used = jobUsed(job);
    job.used.push({ key: uid(), partId: p.id, name: p.name, unit: p.unit || 'copë', qty: num(it.qty), price: 0, cost: num(p.cost), wMonths: num(p.warrantyMonths), added: todayISO(), fromQuote: true });
    await stockMove(p, -num(it.qty), `Punë: ${job.title}`, 'job:' + job.id);
  }
  if (job.used) await save('jobs', job);
  q.jobId = job.id;
  if (q.status !== 'accepted') q.status = 'accepted';
  await save('quotes', q);
  for (const p of S.payments.filter((x) => x.quoteId === q.id && !x.jobId)) { p.jobId = job.id; await save('payments', p); }
  if (short.length) toast(`Puna u krijua. Stoku nuk mjafton: ${short.join(', ')}`);
  else toast(job.used ? `Puna u krijua · ${pl(job.used.length, 'material u mor', 'materiale u morën')} nga magazina` : 'Puna u krijua nga oferta');
  location.hash = `#/job/${job.id}`;
}

async function duplicateQuote(id) {
  const q = getQ(id);
  if (!q) return;
  const copy = JSON.parse(JSON.stringify(q));
  delete copy.id; delete copy.jobId; delete copy.createdAt;
  copy.number = await takeQuoteNumber();
  copy.date = todayISO();
  copy.status = 'draft';
  const saved = await save('quotes', copy);
  toast(`Kopja ${saved.number} u krijua`);
  location.hash = `#/quote/${saved.id}`;
}

async function deleteQuote(id) {
  const q = getQ(id);
  if (!q) return;
  const ok = await confirmDialog('Fshi ofertën?', `${q.number}${q.title ? ' — ' + q.title : ''}`, 'Fshi', true);
  if (!ok) return;
  await removeRecords([{ store: 'quotes', obj: q }], 'Oferta u fshi', '#/quotes');
}

/* Pagesat e lidhura me ofertën (direkt ose përmes punës së krijuar nga oferta) */
function quotePay(q) {
  const list = S.payments.filter((p) => isIncome(p) && (p.quoteId === q.id || (q.jobId && p.jobId === q.jobId)));
  const total = quoteTotals(q).total;
  const paid = r2(sum(list, paidOf));
  const billed = r2(sum(list, 'amount'));
  return { list, total, paid, billed, due: list.length ? Math.max(0, r2(total - paid)) : 0 };
}
function quotePaymentForm(id) {
  const q = getQ(id);
  if (!q) return;
  const P = quotePay(q);
  const open = P.list.find((p) => dueOf(p) > 0);
  if (open) return receiveForm(open.id); // ka tashmë një detyrim → regjistro arkëtim mbi të
  paymentForm(null, { customerId: q.customerId ?? '', jobId: q.jobId || '', quoteId: q.id, description: `Oferta ${q.number}${q.title ? ' – ' + q.title : ''}`, amount: Math.max(0, r2(P.total - P.billed)) || P.total });
}
function quoteFileName(q) {
  const c = cName(q.customerId).replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '');
  return `Oferta_${q.number}${c ? '_' + c : ''}.pdf`;
}

async function shareQuote(id) {
  const q = getQ(id);
  if (!q) return;
  if (!window.jspdf) { toast('Moduli PDF nuk u ngarkua. Rifresko faqen.'); return; }
  const blob = buildQuotePdf(q);
  const name = quoteFileName(q);
  if (NATIVE) {
    const done = await nativeShareFile(blob, name, `Oferta ${q.number}`);
    if (done && q.status === 'draft') toast('PDF u nda', 'Shëno "Dërguar"', () => setQuoteStatus(id, 'sent'));
    return;
  }
  const file = new File([blob], name, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      if (q.status === 'draft') toast('PDF u nda', 'Shëno "Dërguar"', () => setQuoteStatus(id, 'sent'));
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  downloadBlob(blob, name);
  toast('Ky browser nuk ndan dot skedarë — PDF u shkarkua');
}
/* Dërgon PDF-në e ofertës direkt në bisedën WhatsApp të klientit */
async function whatsappQuote(id) {
  const q = getQ(id);
  if (!q) return;
  if (!window.jspdf) { toast('Moduli PDF nuk u ngarkua. Rifresko faqen.'); return; }
  const c = getC(q.customerId);
  const phone = c ? waNumber(c.phone) : '';
  const T = quoteTotals(q);
  const firm = S.settings.companyName ? `\n${S.settings.companyName}` : '';
  const text = `Përshëndetje${c && c.contact ? ' ' + c.contact : ''},\nju dërgoj ofertën ${q.number}${q.title ? ' – ' + q.title : ''}.\nTotali: ${money(T.total)}${firm}`;
  const markSent = () => { if (q.status === 'draft') setQuoteStatus(id, 'sent'); };
  if (await sendPdfWhatsApp(buildQuotePdf(q), quoteFileName(q), phone, text, `Oferta ${q.number}`)) markSent();
}
/* Cili WhatsApp përdoret për punë. Kthen paketën ose "ask" (pyet çdo herë). */
async function waApps() {
  const WA = window.Capacitor?.Plugins?.WhatsAppShare;
  if (!NATIVE || !WA?.listApps) return [];
  try { return (await WA.listApps()).apps || []; } catch (e) { return []; }
}
function waChooser(apps, onPick) {
  const cur = S.settings.waApp;
  const items = apps.map((a) => ({ icon: a.pkg === cur ? 'check' : 'whatsapp', label: a.label + (a.pkg === 'com.whatsapp.w4b' ? ' (Business)' : ''), run: () => onPick(a.pkg) }));
  items.push({ icon: cur === 'ask' ? 'check' : 'list', label: 'Pyet çdo herë (edhe për WhatsApp Dual / Klon)', run: () => onPick('ask') });
  actionSheet('<b>Me cilin WhatsApp punon?</b><div class="muted" style="margin-top:4px">Zgjedhja ruhet. E ndryshon te Cilësimet.</div>', '', items);
}
async function pickWaApp() {
  const cur = S.settings.waApp;
  if (cur) return cur;
  const apps = await waApps();
  if (apps.length <= 1) return apps[0]?.pkg || '';
  return new Promise((resolve) => waChooser(apps, async (pkg) => {
    S.settings.waApp = pkg; await saveSettings(); resolve(pkg);
  }));
}
async function setWaApp() {
  const apps = await waApps();
  if (!apps.length) { toast(NATIVE ? 'Nuk u gjet asnjë WhatsApp në telefon' : 'Kjo zgjedhje punon vetëm në APK'); return; }
  waChooser(apps, async (pkg) => { S.settings.waApp = pkg; await saveSettings(); render(); toast('U ruajt'); });
}
/* Hap bisedën me klientin me mesazhin të shkruar gati */
async function sendWhatsAppText(phone, text) {
  if (NATIVE && window.Capacitor.Plugins.WhatsAppShare?.sendText) {
    const pkg = await pickWaApp();
    try { await window.Capacitor.Plugins.WhatsAppShare.sendText({ phone, text, pkg }); return true; }
    catch (e) { toast(e?.code === 'WHATSAPP_NOT_INSTALLED' ? 'WhatsApp nuk u gjet' : 'Gabim: ' + (e?.message || e)); return false; }
  }
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
  return true;
}
/* Dërgon një PDF direkt në bisedën WhatsApp të numrit. Kthen true nëse u dërgua. */
async function sendPdfWhatsApp(blob, name, phone, text, title) {
  if (NATIVE) {
    const WA = window.Capacitor.Plugins.WhatsAppShare;
    try {
      const data = await blobToBase64(blob);
      await window.Capacitor.Plugins.Filesystem.writeFile({ path: name, data, directory: 'CACHE' });
      const pkg = await pickWaApp();
      await WA.shareFile({ name, phone, text, pkg });
      return true;
    } catch (e) {
      if (e && e.code === 'WHATSAPP_NOT_INSTALLED') {
        toast('WhatsApp nuk u gjet — po hap menunë Ndaj');
        return await nativeShareFile(blob, name, title);
      }
      toast('Gabim: ' + (e && e.message || e));
      return false;
    }
  }
  // Web: ndaj skedarin nëse lejohet, përndryshe shkarko + hap bisedën
  const file = new File([blob], name, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  downloadBlob(blob, name);
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
  toast('PDF u shkarkua — bashkangjite në WhatsApp');
  return true;
}

/* ═══════════════ Nxjerrje llogarie për klientin ═══════════════ */
function statementFileName(c) {
  const n = (c?.name || '').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '');
  return `Nxjerrje_llogarie_${n || 'klienti'}_${todayISO()}.pdf`;
}
function openStatement(id) {
  const c = getC(id);
  if (!c) return;
  const open = S.payments.filter((p) => p.customerId === id && dueOf(p) > 0);
  if (!open.length) { toast('Klienti nuk ka detyrime të papaguara'); return; }
  if (!window.jspdf) { toast('Moduli PDF nuk u ngarkua. Rifresko faqen.'); return; }
  const rest = r2(sum(open, dueOf));
  const late = open.filter(isOverdue).length;
  const head = `<b>Nxjerrje llogarie</b><span class="amount warn">${money(rest)}</span>
    <div class="muted" style="margin-top:4px">${esc(c.name)} · ${pl(open.length, 'detyrim i hapur', 'detyrime të hapura')}${late ? ` · <span style="color:var(--bad)">${late} me vonesë</span>` : ''}</div>`;
  const body = `<div class="muted" style="font-size:13px;padding:4px 0 8px">PDF përmban vetëm detyrimet e papaguara: data, përshkrimi, afati, shuma, paguar, mbetur. Shënimet e tua dhe shpenzimet nuk përfshihen.</div>`;
  const items = [];
  if (c.phone) items.push({ icon: 'whatsapp', label: 'Dërgo në WhatsApp të klientit', run: () => statementWhatsApp(id) });
  items.push({ icon: 'share', label: 'Ndaj PDF', run: () => statementShare(id) });
  if (!NATIVE) items.push({ icon: 'download', label: 'Shkarko PDF', run: () => { downloadBlob(buildStatementPdf(id), statementFileName(c)); toast('PDF u shkarkua'); } });
  actionSheet(head, body, items);
}
async function statementWhatsApp(id) {
  const c = getC(id);
  const rest = r2(sum(S.payments.filter((p) => p.customerId === id), dueOf));
  const firm = S.settings.companyName ? `\n${S.settings.companyName}` : '';
  const text = `Përshëndetje${c.contact ? ' ' + c.contact : ''},\nju dërgoj nxjerrjen e llogarisë më ${fmtDate(todayISO(), true)}.\nShuma e mbetur për t'u paguar: ${money(rest)}${firm}`;
  await sendPdfWhatsApp(buildStatementPdf(id), statementFileName(c), waNumber(c.phone), text, 'Nxjerrje llogarie');
}
async function statementShare(id) {
  const c = getC(id);
  const blob = buildStatementPdf(id), name = statementFileName(c);
  if (NATIVE) { await nativeShareFile(blob, name, 'Nxjerrje llogarie'); return; }
  const file = new File([blob], name, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  downloadBlob(blob, name);
  toast('PDF u shkarkua');
}
function downloadQuote(id) {
  const q = getQ(id);
  if (!q) return;
  if (!window.jspdf) { toast('Moduli PDF nuk u ngarkua. Rifresko faqen.'); return; }
  downloadBlob(buildQuotePdf(q), quoteFileName(q));
  toast('PDF u shkarkua');
}
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
/* APK: shkruan skedarin në app dhe hap menunë "Ndaj" të Android-it (WhatsApp, Drive, Email, Files…) */
async function nativeShareFile(blob, name, title) {
  const { Filesystem, Share } = window.Capacitor.Plugins;
  const data = await blobToBase64(blob);
  const res = await Filesystem.writeFile({ path: name, data, directory: 'CACHE' });
  try {
    await Share.share({ title, files: [res.uri], dialogTitle: title });
  } catch (e) {
    if (/cancel/i.test(String(e && (e.message || e)))) return false;
    throw e;
  }
  return true;
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/* ═══════════════ Katalogu i artikujve ═══════════════ */
function viewCatalog() {
  const cat = [...(S.settings.catalog || [])].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  const listFn = (term) => {
    term = (term || '').toLowerCase().trim();
    const rows = cat.filter((x) => !term || (x.name || '').toLowerCase().includes(term));
    if (!cat.length) return `<div class="empty">${icon('list')}<h3>Katalogu është bosh</h3>
      <p>Ruaj artikujt dhe shërbimet që shet shpesh me çmimin e tyre. Te oferta i zgjedh me një prekje.</p>
      <div class="btn-row" style="justify-content:center"><button class="btn primary" data-action="cat-new">${icon('plus')} Artikull i ri</button>
      ${S.quotes.length ? `<button class="btn" data-action="cat-import">${icon('download')} Merr nga ofertat</button>` : ''}</div></div>`;
    if (!rows.length) return `<div class="list"><div class="empty-line">Asnjë rezultat</div></div>`;
    return `<div class="list">${rows.map((x) => `<div class="row" data-action="cat-open" data-id="${x.id}"><div class="row-main"><div class="row-title">${esc(x.name)}</div>
      <div class="row-sub">${esc(x.unit || 'copë')}</div></div><div class="row-end"><span class="amount">${money(x.price)}</span></div></div>`).join('')}</div>`;
  };
  currentList = listFn;
  const body = (cat.length ? searchBox('Kërko artikull…') : '') + `<div id="list">${listFn('')}</div>`
    + (cat.length && S.quotes.length ? `<div class="btn-row" style="margin-top:16px"><button class="btn" data-action="cat-import">${icon('download')} Shto artikujt nga ofertat e mëparshme</button></div>` : '');
  return { title: 'Katalogu', back: '#/settings', body, fab: 'cat-new' };
}
function catalogForm(item) {
  openForm({
    title: item ? 'Ndrysho artikullin' : 'Artikull i ri',
    values: item || { unit: 'copë' },
    fields: [
      { name: 'name', label: 'Emri / përshkrimi', required: true, placeholder: 'p.sh. Sensor induktiv Lanbao M18' },
      { name: 'unit', label: 'Njësia', placeholder: 'copë', row: true },
      { name: 'price', label: `Çmimi (${S.settings.currency})`, type: 'number', placeholder: '0,00' },
    ],
    onSave: async (v) => {
      const cat = S.settings.catalog = S.settings.catalog || [];
      const obj = { id: item?.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: v.name, unit: v.unit || 'copë', price: num(v.price) };
      const i = cat.findIndex((x) => x.id === obj.id);
      if (i >= 0) cat[i] = obj; else cat.push(obj);
      await saveSettings();
      toast(item ? 'U ruajt' : 'U shtua në katalog');
      return render;
    },
  });
}
function catalogItemSheet(id) {
  const it = (S.settings.catalog || []).find((x) => String(x.id) === String(id));
  if (!it) return;
  actionSheet(`<b>${esc(it.name)}</b><span class="amount">${money(it.price)} / ${esc(it.unit || 'copë')}</span>`, '', [
    { icon: 'edit', label: 'Ndrysho', run: () => catalogForm(it) },
    { icon: 'trash', label: 'Fshi nga katalogu', danger: true, run: async () => {
      S.settings.catalog = S.settings.catalog.filter((x) => x !== it);
      await saveSettings(); render();
      toast('U fshi', 'Zhbëj', async () => { S.settings.catalog.push(it); await saveSettings(); render(); });
    } },
  ]);
}
/* Merr artikujt nga ofertat ekzistuese (çmimi më i fundit për çdo përshkrim) */
async function catalogImport() {
  const cat = S.settings.catalog = S.settings.catalog || [];
  const have = new Set(cat.map((x) => (x.name || '').toLowerCase().trim()));
  const found = new Map();
  for (const q of [...S.quotes].sort((a, b) => (a.date || '').localeCompare(b.date || ''))) {
    for (const i of q.items || []) {
      const k = (i.desc || '').toLowerCase().trim();
      if (k && !have.has(k) && num(i.price)) found.set(k, { name: i.desc.trim(), unit: i.unit || 'copë', price: num(i.price) });
    }
  }
  if (!found.size) { toast('Nuk u gjet asnjë artikull i ri në oferta'); return; }
  const ok = await confirmDialog('Shto nga ofertat?', `U gjetën ${pl(found.size, 'artikull', 'artikuj')} me çmimin e fundit të përdorur.`, 'Shto');
  if (!ok) return;
  let n = 0;
  for (const v of found.values()) cat.push({ id: Date.now().toString(36) + (n++).toString(36), ...v });
  await saveSettings(); render();
  toast(`U shtuan ${pl(n, 'artikull', 'artikuj')}`);
}

/* ═══════════════ Raporti i ndërhyrjes ═══════════════ */
function reportFileName(j) {
  const c = cName(j.customerId).replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '');
  return `Raport_R-${j.id}${c ? '_' + c : ''}.pdf`;
}
function openReport(id) {
  const j = getJ(id);
  if (!j) return;
  if (!window.jspdf) { toast('Moduli PDF nuk u ngarkua. Rifresko faqen.'); return; }
  const c = getC(j.customerId);
  const missing = [!j.workDone && 'puna e kryer', !j.parts && !jobUsed(j).length && 'pjesët', !j.sign && 'firma e klientit'].filter(Boolean);
  const head = `<b>Raport ndërhyrjeje R-${j.id}</b><div class="muted" style="margin-top:4px">${esc(j.title)}${c ? ' · ' + esc(c.name) : ''}</div>`;
  const body = `<div class="muted" style="font-size:13px;padding:4px 0 8px">Përmban: problemin, punën e kryer, pjesët, orët dhe km, me vend për firmat. Nuk ka çmime dhe as shënimet private.${missing.length ? `<br><span style="color:var(--warn)">Mungon: ${missing.join(', ')} — plotësoji te "Ndrysho".</span>` : ''}</div>`;
  const items = [];
  if (c?.phone) items.push({ icon: 'whatsapp', label: 'Dërgo në WhatsApp të klientit', run: () => {
    const firm = S.settings.companyName ? `\n${S.settings.companyName}` : '';
    sendPdfWhatsApp(buildReportPdf(j), reportFileName(j), waNumber(c.phone), `Përshëndetje${c.contact ? ' ' + c.contact : ''},\nju dërgoj raportin e ndërhyrjes për "${j.title}".${firm}`, 'Raport ndërhyrjeje');
  } });
  items.push({ icon: 'share', label: 'Ndaj PDF', run: () => sharePdf(buildReportPdf(j), reportFileName(j), 'Raport ndërhyrjeje') });
  if (!NATIVE) items.push({ icon: 'download', label: 'Shkarko PDF', run: () => { downloadBlob(buildReportPdf(j), reportFileName(j)); toast('PDF u shkarkua'); } });
  items.push({ icon: 'pen', label: j.sign ? 'Firmo përsëri në ekran' : 'Firmos klienti në ekran', run: () => signaturePad(j.id) });
  if (j.sign) items.push({ icon: 'close', label: 'Hiq firmën', run: async () => { delete j.sign; await save('jobs', j); render(); toast('Firma u hoq'); } });
  items.push({ icon: 'edit', label: 'Plotëso punën / pjesët', run: () => jobForm(j) });
  actionSheet(head, body, items);
}
async function sharePdf(blob, name, title) {
  if (NATIVE) { await nativeShareFile(blob, name, title); return; }
  const file = new File([blob], name, { type: blob.type || 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  downloadBlob(blob, name);
  toast('PDF u shkarkua');
}

/* ═══════════════ Pasqyra ═══════════════ */
function fmtShort(n) {
  const a = Math.abs(n);
  if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace('.', ',') + 'M';
  if (a >= 1e3) return (n / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace('.', ',').replace(/,0$/, '') + 'k';
  return String(Math.round(n));
}
const jobDoneDate = (j) => j.doneDate || j.date || '';
function yearStats(y) {
  const Y = String(y);
  const M = Array.from({ length: 12 }, () => ({ inc: 0, exp: 0, jobs: 0, jobVal: 0, hours: 0 }));
  const clients = new Map();
  const cats = {};
  for (const p of S.payments) {
    if (isIncome(p)) {
      for (const x of payList(p)) {
        if (!(x.date || '').startsWith(Y)) continue;
        M[+x.date.slice(5, 7) - 1].inc += num(x.amount);
        if (p.customerId) clients.set(p.customerId, (clients.get(p.customerId) || 0) + num(x.amount));
      }
    } else if ((p.date || '').startsWith(Y)) {
      M[+p.date.slice(5, 7) - 1].exp += num(p.amount);
      const k = p.category || 'other';
      cats[k] = (cats[k] || 0) + num(p.amount);
    }
  }
  for (const j of S.jobs) {
    const d = jobDoneDate(j);
    if (j.status !== 'done' || !d.startsWith(Y)) continue;
    const m = M[+d.slice(5, 7) - 1];
    m.jobs++; m.jobVal += jobTotal(j); m.hours += num(j.hours);
  }
  // Sa ditë pas faturimit paguan klientët (pagesat e mbyllura këtë vit)
  const delays = [];
  for (const p of S.payments) {
    if (payState(p) !== 'paid' || !p.date) continue;
    const last = payList(p).map((x) => x.date || '').sort().pop();
    if (last && last.startsWith(Y)) delays.push({ c: p.customerId, d: Math.max(0, daysBetween(p.date, last)) });
  }
  const quotes = S.quotes.filter((q) => (q.date || '').startsWith(Y));
  return { M, clients, cats, delays, quotes };
}
function barChart({ groups, series, line, sel, y, height = 190, axis = true }) {
  const W = 340, H = height, padL = 34, padB = 22, padT = 10;
  const max = Math.max(1, ...groups.flatMap((g) => series.map((s) => g[s.key])), ...(line ? groups.map((g) => g[line.key]) : []));
  const min = line ? Math.min(0, ...groups.map((g) => g[line.key])) : 0;
  const span = max - min;
  const yv = (v) => padT + (H - padT - padB) * (1 - (v - min) / span);
  const gw = (W - padL) / groups.length;
  const bw = Math.min(10, (gw - 6) / series.length);
  let g = '';
  for (let i = 0; i <= 3; i++) {
    const v = min + span * i / 3, yy = yv(v);
    g += `<line x1="${padL}" x2="${W}" y1="${yy}" y2="${yy}" class="grid"/>${axis ? `<text x="${padL - 4}" y="${yy + 3}" class="ax" text-anchor="end">${fmtShort(v)}</text>` : ''}`;
  }
  if (min < 0) g += `<line x1="${padL}" x2="${W}" y1="${yv(0)}" y2="${yv(0)}" class="zero"/>`;
  groups.forEach((gr, i) => {
    const x0 = padL + i * gw;
    if (sel === i) g += `<rect x="${x0 + 1}" y="${padT - 4}" width="${gw - 2}" height="${H - padT - padB + 8}" rx="4" class="selbg"/>`;
    const tot = series.length * bw + (series.length - 1) * 2;
    series.forEach((s, k) => {
      const v = gr[s.key];
      if (!v) return;
      const bx = x0 + (gw - tot) / 2 + k * (bw + 2);
      g += `<rect x="${bx}" y="${yv(v)}" width="${bw}" height="${Math.max(1, yv(0) - yv(v))}" rx="2" class="${s.cls}"/>`;
    });
    g += `<text x="${x0 + gw / 2}" y="${H - 6}" class="ax${sel === i ? ' on' : ''}" text-anchor="middle">${MONTHS_SHORT[i]}</text>`;
    if (series.length === 1 && gr[series[0].key]) g += `<text x="${x0 + gw / 2}" y="${yv(gr[series[0].key]) - 3}" class="lbl" text-anchor="middle">${series[0].fmt ? series[0].fmt(gr[series[0].key]) : gr[series[0].key]}</text>`;
    g += `<rect x="${x0}" y="0" width="${gw}" height="${H}" fill="transparent" data-action="stats-month" data-y="${y}" data-m="${i}"/>`;
  });
  if (line) {
    const pts = groups.map((gr, i) => `${padL + i * gw + gw / 2},${yv(gr[line.key])}`).join(' ');
    g += `<polyline points="${pts}" class="${line.cls}" fill="none"/>` + groups.map((gr, i) => `<circle cx="${padL + i * gw + gw / 2}" cy="${yv(gr[line.key])}" r="2.4" class="${line.cls}-dot"/>`).join('');
  }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
function viewStats(q) {
  const nowY = new Date().getFullYear();
  const y = +q.y || nowY;
  const isNow = y === nowY;
  const st = yearStats(y);
  const sel = q.m != null && q.m !== '' ? +q.m : (isNow ? new Date().getMonth() : null);
  const M = st.M.map((m) => ({ ...m, inc: r2(m.inc), exp: r2(m.exp), profit: r2(m.inc - m.exp) }));
  const T = M.reduce((a, m) => ({ inc: a.inc + m.inc, exp: a.exp + m.exp, jobs: a.jobs + m.jobs, hours: a.hours + m.hours, jobVal: a.jobVal + m.jobVal }), { inc: 0, exp: 0, jobs: 0, hours: 0, jobVal: 0 });
  const profit = r2(T.inc - T.exp);
  const due = r2(sum(S.payments, dueOf));
  const years = [...new Set([nowY, ...S.payments.map((p) => +(p.date || '').slice(0, 4)), ...S.jobs.map((j) => +(j.date || '').slice(0, 4))].filter(Boolean))].sort();

  let body = `<div class="year-nav">
    <button class="icon-btn" data-action="stats-year" data-y="${y - 1}" ${y - 1 < years[0] ? 'disabled' : ''} aria-label="Viti i kaluar">${icon('back')}</button>
    <b>${y}</b>
    <button class="icon-btn flip" data-action="stats-year" data-y="${y + 1}" ${y + 1 > nowY ? 'disabled' : ''} aria-label="Viti tjetër">${icon('back')}</button></div>`;

  body += `<div class="tiles">
    <div class="tile"><div class="tile-label">Arkëtuar</div><div class="tile-value" style="color:var(--ok)">${money(T.inc)}</div></div>
    <div class="tile"><div class="tile-label">Shpenzime</div><div class="tile-value" style="color:var(--bad)">${money(T.exp)}</div></div>
    <div class="tile"><div class="tile-label">Fitimi</div><div class="tile-value"${profit < 0 ? ' style="color:var(--bad)"' : ''}>${money(profit)}</div><div class="tile-sub">${T.inc ? Math.round(profit / T.inc * 100) + '% e arkëtimeve' : '&nbsp;'}</div></div>
    <a class="tile" href="#/payments?f=pending"><div class="tile-label">Për t'u mbledhur sot</div><div class="tile-value" style="color:var(--warn)">${money(due)}</div></a>
  </div>`;

  body += section('Muaj për muaj', `<div class="card pad">
      <div class="legend"><span class="lg inc"></span>Arkëtuar<span class="lg exp"></span>Shpenzime<span class="lg pr"></span>Fitimi</div>
      ${barChart({ groups: M, series: [{ key: 'inc', cls: 'b-inc' }, { key: 'exp', cls: 'b-exp' }], line: { key: 'profit', cls: 'l-pr' }, sel, y })}
      ${sel != null ? `<div class="month-box"><b>${MONTHS[sel].replace(/^./, (c) => c.toUpperCase())} ${y}</b>
        <div class="money-grid"><div><span>Arkëtuar</span><b style="color:var(--ok)">${money(M[sel].inc)}</b></div>
        <div><span>Shpenzime</span><b style="color:var(--bad)">${money(M[sel].exp)}</b></div>
        <div><span>Fitimi</span><b>${money(M[sel].profit)}</b></div></div>
        <div class="muted" style="text-align:center;margin-top:6px">${pl(M[sel].jobs, 'punë e mbyllur', 'punë të mbyllura')}${M[sel].jobVal ? ' · vlera ' + money(r2(M[sel].jobVal)) : ''}${M[sel].hours ? ' · ' + fmtNum(M[sel].hours).replace(/,00$/, '') + ' orë' : ''}</div></div>`
        : '<div class="muted" style="text-align:center;margin-top:6px">Prek një muaj për detajet</div>'}
    </div>`);

  body += section('Punë të mbyllura', `<div class="card pad">
      <div class="legend">${pl(T.jobs, 'punë', 'punë')} këtë vit${T.jobVal ? ' · vlera ' + money(r2(T.jobVal)) : ''}${T.hours ? ' · ' + fmtNum(T.hours).replace(/,00$/, '') + ' orë pune' : ''}</div>
      ${barChart({ groups: M, series: [{ key: 'jobs', cls: 'b-job' }], sel, y, height: 150, axis: false })}</div>`);

  const catList = Object.entries(st.cats).sort((a, b) => b[1] - a[1]);
  if (catList.length) {
    const mx = catList[0][1];
    body += section('Ku shkojnë shpenzimet', `<div class="card pad">${catList.map(([k, v]) => `<div class="hbar"><div class="hb-top"><span>${esc(EXP_CATS[k] || k)}</span><b>${money(r2(v))}</b></div>
      <div class="hb-track"><div style="width:${Math.max(2, v / mx * 100)}%"></div></div><small>${Math.round(v / T.exp * 100)}%</small></div>`).join('')}</div>`);
  }

  const delayBy = new Map();
  for (const d of st.delays) { const a = delayBy.get(d.c) || []; a.push(d.d); delayBy.set(d.c, a); }
  const avg = (a) => Math.round(a.reduce((x, y2) => x + y2, 0) / a.length);
  const top = [...st.clients.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length) {
    const mx = top[0][1];
    body += section('Klientët më të mirë', `<div class="card pad">${top.map(([cid, v]) => {
      const dl = delayBy.get(cid);
      const owes = r2(sum(S.payments.filter((p) => p.customerId === cid), dueOf));
      return `<a class="hbar" href="#/customer/${cid}"><div class="hb-top"><span>${esc(cName(cid) || '—')}</span><b>${money(r2(v))}</b></div>
        <div class="hb-track"><div class="ok" style="width:${Math.max(2, v / mx * 100)}%"></div></div>
        <small>${dl ? `paguan mesatarisht pas ${pl(avg(dl), 'dite', 'ditësh')}` : ''}${owes ? `${dl ? ' · ' : ''}<span style="color:var(--warn)">detyrim ${money(owes)}</span>` : ''}</small></a>`;
    }).join('')}</div>`);
  }

  const qs = st.quotes;
  const sent = qs.filter((x) => x.status !== 'draft');
  const acc = qs.filter((x) => x.status === 'accepted');
  const rej = qs.filter((x) => x.status === 'rejected');
  const allDelays = st.delays.map((d) => d.d);
  body += section('Ofertat dhe pagesat', `<div class="card info">
      <div class="info-row"><div class="k">Oferta</div><div class="v">${pl(qs.length, 'ofertë', 'oferta')} · ${sent.length} të dërguara</div></div>
      <div class="info-row"><div class="k">Pranuar</div><div class="v">${acc.length}${sent.length ? ` nga ${sent.length} · <b>${Math.round(acc.length / sent.length * 100)}%</b>` : ''}${rej.length ? ` · ${rej.length} refuzuar` : ''}</div></div>
      <div class="info-row"><div class="k">Vlera e pranuar</div><div class="v">${money(r2(sum(acc, (x) => quoteTotals(x).total)))}</div></div>
      <div class="info-row"><div class="k">Abonime</div><div class="v">${(() => { const a = S.customers.flatMap((c) => subsOf(c).filter((x) => x.active)); return a.length ? `${pl(a.length, 'aktiv', 'aktive')} · <b>${money(r2(sum(a, 'amount')))}</b> / muaj` : '<span class="muted">—</span>'; })()}</div></div>
      <div class="info-row"><div class="k">Koha e pagesës</div><div class="v">${allDelays.length ? `Klientët paguajnë mesatarisht <b>${pl(avg(allDelays), 'ditë', 'ditë')}</b> pas faturimit` : '<span class="muted">Ende pa të dhëna</span>'}</div></div>
    </div>`);

  return { title: 'Pasqyra', back: '#/home', tab: 'home', body };
}

/* ═══════════════ Makineritë e klientit ═══════════════ */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const normName = (x) => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
function addMonths(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1 + Number(n), 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(d, last));
  return isoDate(t);
}
const machinesOf = (c) => (c && Array.isArray(c.machines) ? c.machines : []);
const findMachine = (cid, mid) => machinesOf(getC(cid)).find((m) => m.id === mid);
function machineJobs(c, m) {
  return S.jobs.filter((j) => j.customerId === c.id && (j.machineId === m.id || (!j.machineId && normName(j.machine) === normName(m.name))))
    .sort((a, b) => (jobDoneDate(b) || '').localeCompare(jobDoneDate(a) || ''));
}
function allServices() {
  const out = [];
  for (const c of S.customers) for (const m of machinesOf(c)) if (num(m.svcMonths) > 0 && m.svcNext) out.push({ c, m });
  return out.sort((a, b) => a.m.svcNext.localeCompare(b.m.svcNext));
}
function svcBadge(m) {
  if (!m.svcNext) return '';
  const d = daysBetween(todayISO(), m.svcNext);
  if (d < 0) return badge(`Vonesë ${pl(-d, 'ditë', 'ditë')}`, 'bad');
  if (d === 0) return badge('Sot', 'warn');
  if (d <= 7) return badge(`Pas ${pl(d, 'dite', 'ditësh')}`, 'warn');
  return badge(fmtDate(m.svcNext), 'neutral');
}
function machineRow(c, m, showClient) {
  const n = machineJobs(c, m).length;
  const sub = [showClient ? c.name : '', m.serial ? 'S/N ' + m.serial : '', pl(n, 'ndërhyrje', 'ndërhyrje'),
    num(m.svcMonths) > 0 ? `servis çdo ${m.svcMonths} muaj` : ''].filter(Boolean).join(' · ');
  return `<a class="row" href="#/machine/${c.id}/${m.id}"><div class="avatar sm">${icon('tool')}</div><div class="row-main"><div class="row-title">${esc(m.name)}</div><div class="row-sub">${esc(sub)}</div></div>
    <div class="row-end">${num(m.svcMonths) > 0 ? svcBadge(m) : ''}</div></a>`;
}
function svcRow({ c, m }) {
  return `<a class="row" href="#/machine/${c.id}/${m.id}"><div class="avatar sm">${icon('repeat')}</div><div class="row-main"><div class="row-title">${esc(m.name)}</div>
    <div class="row-sub">${esc(c.name)} · ${esc(fmtDate(m.svcNext))} · çdo ${esc(m.svcMonths)} muaj</div></div><div class="row-end">${svcBadge(m)}</div></a>`;
}
async function ensureMachine(cid, name) {
  const c = getC(cid);
  if (!c || !String(name || '').trim()) return '';
  c.machines = machinesOf(c);
  let m = c.machines.find((x) => normName(x.name) === normName(name));
  if (!m) { m = { id: uid(), name: String(name).trim(), serial: '', notes: '', svcMonths: 0, svcNext: '' }; c.machines.push(m); await save('customers', c); }
  return m.id;
}
function viewMachine(cid, mid) {
  const c = getC(cid);
  const m = findMachine(cid, mid);
  if (!c || !m) return notFound('Makineria', '#/customers');
  const jobs = machineJobs(c, m);
  const key = `${cid}:${mid}`;
  let body = `<div class="title-block"><h2>${esc(m.name)}</h2><div class="sub"><a href="#/customer/${c.id}">${esc(c.name)}</a>${m.serial ? ' · S/N ' + esc(m.serial) : ''}</div></div>`;
  if (m.notes) body += `<div class="card info" style="margin-top:12px"><div class="info-row"><div class="k">Shënime</div><div class="v">${esc(m.notes)}</div></div></div>`;

  const plan = num(m.svcMonths) > 0;
  body += section('Servis periodik', plan ? `<div class="card info">
      <div class="info-row"><div class="k">Sa shpesh</div><div class="v">Çdo ${esc(m.svcMonths)} muaj</div></div>
      <div class="info-row"><div class="k">I radhës</div><div class="v">${m.svcNext ? esc(fmtDate(m.svcNext, true)) + ' ' + svcBadge(m) : '—'}</div></div>
      ${m.svcLast ? `<div class="info-row"><div class="k">I fundit</div><div class="v">${esc(fmtDate(m.svcLast, true))}</div></div>` : ''}
      <div class="info-row"><div class="k">Njoftimi</div><div class="v">3 ditë para, në orën e njoftimeve</div></div>
    </div><div class="btn-row"><button class="btn primary" data-action="svc-job" data-id="${key}">${icon('briefcase')} Krijo punën e servisit</button>
      <button class="btn" data-action="svc-done" data-id="${key}">${icon('check')} Shëno të kryer sot</button></div>`
    : `<div class="card pad"><div class="muted">Pa servis periodik. Vendos p.sh. "çdo 6 muaj" dhe Atlas të njofton 3 ditë para.</div>
      <div class="btn-row"><button class="btn primary" data-action="edit-machine" data-id="${key}">${icon('repeat')} Vendos servis periodik</button></div></div>`);

  body += `<div class="section"><div class="section-head"><h2>Historiku i ndërhyrjeve</h2><button class="link" data-action="machine-job" data-id="${key}">${icon('plus')} Punë e re</button></div>
    ${jobs.length ? `<div class="list">${jobs.map((j) => {
      const parts = [...jobUsed(j).map((u) => `${fmtQty(u.qty)} × ${u.name}`), ...String(j.parts || '').split('\n').map((x) => x.trim()).filter(Boolean)];
      return `<a class="row" href="#/job/${j.id}"><div class="row-main"><div class="row-title">${esc(j.title)}</div>
        <div class="row-sub">${esc(jobDoneDate(j) ? fmtDate(jobDoneDate(j), true) : 'Pa datë')} · ${esc(JOB_STATUS[j.status]?.label || '')}</div>
        ${j.workDone ? `<div class="row-note">${esc(j.workDone.length > 110 ? j.workDone.slice(0, 110) + '…' : j.workDone)}</div>` : ''}
        ${parts.length ? `<div class="row-note">Pjesë: ${esc(parts.join(', ').slice(0, 120))}</div>` : ''}</div></a>`;
    }).join('')}</div>` : '<div class="list"><div class="empty-line">Ende pa ndërhyrje te kjo makineri</div></div>'}</div>`;
  body += `<div class="danger-zone"><button class="btn danger" data-action="delete-machine" data-id="${key}">${icon('trash')} Fshi makinerinë</button></div>`;
  return { title: 'Makineria', back: `#/customer/${cid}`, tab: 'customers', body, actions: [{ icon: 'edit', action: 'edit-machine', id: key, label: 'Ndrysho' }] };
}
function machineForm(cid, m) {
  const fields = [];
  if (!cid) fields.push({ name: 'customerId', label: 'Klienti', type: 'select', options: customerOptions(), required: true });
  fields.push(
    { name: 'name', label: 'Makineria / pajisja', required: true, placeholder: 'p.sh. Biesse Akron 1400' },
    { name: 'serial', label: 'Nr. serial (opsional)' },
    ...(cid && locsOf(getC(cid)).length > 1 ? [{ name: 'locId', label: 'Lokacioni', type: 'select', options: locsOf(getC(cid)).map((l) => [l.id, l.name]) }] : []),
    { name: 'svcMonths', label: 'Servis periodik çdo (muaj)', type: 'number', placeholder: 'p.sh. 6', row: true },
    { name: 'svcNext', label: 'Servisi i radhës', type: 'date', hint: 'Bosh = pa servis' },
    { name: 'notes', label: 'Shënime', type: 'textarea', rows: 2, placeholder: 'p.sh. PLC Siemens S7-300, inverter Bonfiglioli' },
  );
  openForm({
    title: m ? 'Ndrysho makinerinë' : (cid ? 'Makineri e re' : 'Servis periodik i ri'),
    values: m ? { ...m, svcMonths: num(m.svcMonths) || '' } : { svcMonths: cid ? '' : 6 },
    fields,
    onChange: (form) => {
      const e = form.elements;
      if (num(e.svcMonths.value) > 0 && !e.svcNext.value) e.svcNext.value = addMonths(todayISO(), num(e.svcMonths.value));
    },
    onSave: async (v) => {
      const c = getC(cid || Number(v.customerId));
      if (!c) { toast('Zgjidh klientin'); return false; }
      c.machines = machinesOf(c);
      if (c.machines.some((x) => x.id !== m?.id && normName(x.name) === normName(v.name))) { toast('Kjo makineri ekziston te ky klient'); return false; }
      const months = num(v.svcMonths);
      const obj = { ...(m || {}), id: m?.id || uid(), name: v.name.trim(), serial: v.serial || '', notes: v.notes || '', locId: v.locId || m?.locId || '',
        svcMonths: months > 0 ? months : 0, svcNext: months > 0 ? (v.svcNext || addMonths(todayISO(), months)) : '' };
      const i = c.machines.findIndex((x) => x.id === obj.id);
      if (i >= 0) c.machines[i] = obj; else c.machines.push(obj);
      // Punët e vjetra me emrin e vjetër ndjekin makinerinë
      if (m && normName(m.name) !== normName(obj.name)) {
        for (const j of S.jobs.filter((x) => x.customerId === c.id && (x.machineId === m.id || normName(x.machine) === normName(m.name)))) {
          j.machine = obj.name; j.machineId = obj.id; await save('jobs', j);
        }
      }
      await save('customers', c);
      toast(m ? 'U ruajt' : 'Makineria u shtua');
      return () => { if (m) render(); else location.hash = `#/machine/${c.id}/${obj.id}`; };
    },
  });
}
async function deleteMachine(cid, mid) {
  const c = getC(cid);
  const m = findMachine(cid, mid);
  if (!c || !m) return;
  const ok = await confirmDialog('Fshi makinerinë?', `"${m.name}" dhe plani i servisit do fshihen. Punët e kryera mbeten.`, 'Fshi', true);
  if (!ok) return;
  c.machines = machinesOf(c).filter((x) => x.id !== mid);
  for (const j of S.jobs.filter((x) => x.machineId === mid)) { j.machineId = ''; await save('jobs', j); }
  await save('customers', c);
  location.replace(`#/customer/${cid}`);
  toast('Makineria u fshi');
}
async function completeService(key, date) {
  const [cid, mid] = String(key).split(':');
  const c = getC(Number(cid));
  const m = findMachine(Number(cid), mid);
  if (!c || !m || !(num(m.svcMonths) > 0)) return null;
  const when = date || todayISO();
  if (m.svcLast === when && m.svcNext === addMonths(when, m.svcMonths)) return null; // tashmë e shënuar
  const prev = { svcNext: m.svcNext, svcLast: m.svcLast };
  m.svcLast = when;
  m.svcNext = addMonths(m.svcLast, m.svcMonths);
  await save('customers', c);
  return { c, m, prev };
}
function serviceJob(key) {
  const [cid, mid] = key.split(':');
  const m = findMachine(Number(cid), mid);
  if (!m) return;
  const t = todayISO();
  jobForm(null, { customerId: Number(cid), machine: m.name, machineId: m.id, serviceOf: key, title: `Servis periodik – ${m.name}`, date: m.svcNext && m.svcNext > t ? m.svcNext : t });
}
async function serviceDoneNow(key) {
  const r = await completeService(key, todayISO());
  if (!r) return;
  render();
  toast(`Servisi u shënua · i radhës ${fmtDate(r.m.svcNext)}`, 'Zhbëj', async () => { Object.assign(r.m, r.prev); await save('customers', r.c); render(); });
}
function viewServices() {
  const all = allServices();
  const t = todayISO();
  const late = all.filter((x) => x.m.svcNext < t);
  const soon = all.filter((x) => x.m.svcNext >= t && daysBetween(t, x.m.svcNext) <= 30);
  const later = all.filter((x) => daysBetween(t, x.m.svcNext) > 30);
  let body = '';
  if (!all.length) {
    body = emptyState('repeat', 'Asnjë servis periodik', 'Shto makinerinë e klientit dhe sa shpesh i bëhet servis. Atlas të njofton 3 ditë para.', 'new-service', 'Servis i ri');
  } else {
    body += `<div class="notice info">${icon('bell')}<div class="grow">Njoftimi vjen <b>3 ditë para</b> çdo servisi, në orën ${esc(S.settings.notifHour || '08:00')}.</div></div>`;
    if (late.length) body += section('Me vonesë', `<div class="list">${late.map(svcRow).join('')}</div>`);
    if (soon.length) body += section('30 ditët e ardhshme', `<div class="list">${soon.map(svcRow).join('')}</div>`);
    if (later.length) body += section('Më vonë', `<div class="list">${later.map(svcRow).join('')}</div>`);
  }
  return { title: 'Servise periodike', back: '#/jobs', tab: 'jobs', fab: 'new-service', body };
}

/* Detajet e punës së kryer për një pagesë (për nxjerrjen e llogarisë) */
function payDetails(p) {
  const j = p.jobId ? getJ(p.jobId) : null;
  const q = p.quoteId ? getQ(p.quoteId) : (j && j.quoteId ? getQ(j.quoteId) : null);
  const n = (x) => fmtNum(x).replace(/,00$/, '');
  const out = [];
  if (q && (q.items || []).length && (!j || j.quoteId === q.id)) {
    for (const it of q.items.filter((i) => i.desc)) out.push(`${n(num(it.qty))} ${it.unit || 'copë'} × ${it.desc} — ${money(num(it.price))}`);
  } else if (j) {
    if (num(j.price)) out.push(`${n(jobQty(j))} ${j.unit || 'copë'} × ${money(num(j.price))}`);
    if (num(j.hours)) out.push(`${n(j.hours)} orë pune${jobHourRate(j) ? ' × ' + money(jobHourRate(j)) : ''}`);
    if (num(j.km)) out.push(`${n(j.km)} km${jobKmRate(j) ? ' × ' + money(jobKmRate(j)) : ''}`);
    for (const u of jobUsed(j)) if (!u.fromQuote) out.push(`${n(u.qty)} ${u.unit || 'copë'} × ${u.name}${num(u.price) ? ' — ' + money(num(u.price)) : ''}`);
  }
  if (j && j.machine && !normName(j.title).includes(normName(j.machine))) out.unshift(`Makineria: ${j.machine}`);
  if (j && jobDoneDate(j) && j.status === 'done') out.push(`Kryer më ${fmtDateNum(jobDoneDate(j))}`);
  return out.slice(0, 8);
}

/* ═══════════════ Pagesa të dyfishta ═══════════════ */
/* Lidh pagesat e ofertave me punët e tyre dhe heq pagesat automatike të tepërta (të papaguara) */
async function repairDuplicatePayments() {
  let fixed = 0;
  for (const q of S.quotes.filter((x) => x.jobId && getJ(x.jobId))) {
    for (const p of S.payments.filter((x) => x.quoteId === q.id && !x.jobId)) { p.jobId = q.jobId; await save('payments', p); }
  }
  for (const j of S.jobs) {
    const total = jobTotal(j);
    if (!total) continue;
    const autos = jobPays(j.id).filter((p) => p.auto && isIncome(p) && paidOf(p) === 0).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    for (const a of autos) {
      const billedWithout = r2(jobBilled(j.id) - num(a.amount));
      if (billedWithout >= total - 0.01) {
        S.payments = S.payments.filter((x) => x !== a);
        await DB.del('payments', a.id);
        fixed++;
      }
    }
  }
  return fixed;
}
/* Pagesa që duken dyfishe: i njëjti klient, e njëjta vlerë, e njëjta punë ose i njëjti përshkrim, të dyja të hapura */
function duplicatePayments() {
  const open = S.payments.filter((p) => isIncome(p) && dueOf(p) > 0);
  const seen = new Map(), dup = new Set();
  for (const p of open) {
    const job = p.jobId ? 'j' + p.jobId : 'd' + normName(p.description);
    const k = `${p.customerId}|${r2(num(p.amount))}|${job}`;
    if (seen.has(k)) { dup.add(seen.get(k)); dup.add(p); } else seen.set(k, p);
  }
  return [...dup];
}

/* ═══════════════ Fitimi për punë ═══════════════ */
const jobCost = (j) => r2(sum(S.payments.filter((p) => p.jobId === j.id && !isIncome(p)), 'amount') + jobPartsCost(j));

/* ═══════════════ Faturë proforma ═══════════════ */
async function takeProformaNo() {
  const s = S.settings;
  const n = Math.max(1, Math.floor(num(s.proformaNext) || 1));
  s.proformaNext = n + 1;
  await saveSettings();
  return `${s.proformaPrefix || 'PF'}-${new Date().getFullYear()}-${String(n).padStart(3, '0')}`;
}
function proformaData(kind, obj) {
  if (kind === 'quote') {
    return { title: obj.title || '', customerId: obj.customerId, lines: (obj.items || []).filter((i) => i.desc || num(i.price)),
      vat: obj.vat, discount: obj.discount, paid: quotePay(obj).paid };
  }
  const q = obj.quoteId ? getQ(obj.quoteId) : null;
  if (q) return { ...proformaData('quote', q), title: obj.title, paid: jobPaid(obj.id) };
  const lines = [];
  if (num(obj.price)) lines.push({ desc: obj.title + (obj.machine && !normName(obj.title).includes(normName(obj.machine)) ? ` – ${obj.machine}` : ''), qty: jobQty(obj), unit: obj.unit || 'copë', price: num(obj.price) });
  if (num(obj.hours) && jobHourRate(obj)) lines.push({ desc: 'Orë pune', qty: num(obj.hours), unit: 'orë', price: jobHourRate(obj) });
  if (num(obj.km) && jobKmRate(obj)) lines.push({ desc: 'Transport', qty: num(obj.km), unit: 'km', price: jobKmRate(obj) });
  for (const u of jobUsed(obj)) if (num(u.price)) lines.push({ desc: u.name, qty: num(u.qty), unit: u.unit || 'copë', price: num(u.price) });
  return { title: obj.title, customerId: obj.customerId, lines, vat: 0, discount: 0, paid: jobPaid(obj.id) };
}
async function openProforma(kind, id) {
  const obj = kind === 'quote' ? getQ(id) : getJ(id);
  if (!obj) return;
  if (!window.jspdf) { toast('Moduli PDF nuk u ngarkua. Rifresko faqen.'); return; }
  const d = proformaData(kind, obj);
  if (!d.lines.length) { toast('Vendos çmimin te puna që të dalë proforma'); return; }
  if (!obj.proformaNo) { obj.proformaNo = await takeProformaNo(); obj.proformaDate = todayISO(); await save(kind === 'quote' ? 'quotes' : 'jobs', obj); }
  const make = () => buildProformaPdf({ ...d, no: obj.proformaNo, date: obj.proformaDate || todayISO() });
  const total = make().total;
  const c = getC(d.customerId);
  const name = `Proforma_${obj.proformaNo}.pdf`;
  const rest = Math.max(0, r2(total - num(d.paid)));
  const head = `<b>Faturë proforma ${esc(obj.proformaNo)}</b><span class="amount">${money(total)}</span>
    <div class="muted" style="margin-top:4px">${c ? esc(c.name) : 'Pa klient'}${d.paid > 0 ? ` · për t'u paguar ${money(rest)}` : ''}</div>`;
  const note = `<div class="muted" style="font-size:13px;padding:4px 0 8px">Dokument informues për pagesën, jo faturë tatimore.${S.settings.bankInfo ? '' : '<br><span style="color:var(--warn)">Shto të dhënat bankare te Cilësime → Profili dhe firma, që të dalin te proforma.</span>'}</div>`;
  const items = [];
  if (c?.phone) items.push({ icon: 'whatsapp', label: 'Dërgo në WhatsApp të klientit', run: () => {
    const firm = S.settings.companyName ? `\n${S.settings.companyName}` : '';
    sendPdfWhatsApp(make().blob, name, waNumber(c.phone), `Përshëndetje${c.contact ? ' ' + c.contact : ''},\nju dërgoj faturën proforma ${obj.proformaNo}${d.title ? ' për "' + d.title + '"' : ''}.\nTotali: ${money(total)}${d.paid > 0 ? `\nPër t'u paguar: ${money(rest)}` : ''}${firm}`, 'Proforma');
  } });
  items.push({ icon: 'share', label: 'Ndaj PDF', run: () => sharePdf(make().blob, name, 'Proforma') });
  if (!NATIVE) items.push({ icon: 'download', label: 'Shkarko PDF', run: () => { downloadBlob(make().blob, name); toast('PDF u shkarkua'); } });
  actionSheet(head, note, items);
}

/* ═══════════════ Agjenda e javës ═══════════════ */
function viewAgenda(q) {
  const off = Number(q.w) || 0;
  const s0 = new Date(); s0.setHours(0, 0, 0, 0);
  s0.setDate(s0.getDate() - ((s0.getDay() + 6) % 7) + off * 7);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(s0); d.setDate(s0.getDate() + i); return d; });
  const t = todayISO();
  const svcs = allServices();
  const e = days[6];
  const label = s0.getMonth() === e.getMonth() ? `${s0.getDate()} – ${e.getDate()} ${MONTHS[e.getMonth()]}` : `${s0.getDate()} ${MONTHS_SHORT[s0.getMonth()]} – ${e.getDate()} ${MONTHS_SHORT[e.getMonth()]}`;
  let nJ = 0, nS = 0, nP = 0;
  let blocks = '';
  for (const d of days) {
    const iso = isoDate(d);
    const jobs = S.jobs.filter((j) => j.date === iso && j.status !== 'cancelled').sort(jobSort);
    const sv = svcs.filter((x) => x.m.svcNext === iso);
    const pays = S.payments.filter((p) => dueOf(p) > 0 && p.dueDate === iso);
    nJ += jobs.length; nS += sv.length; nP += pays.length;
    const items = [...jobs.map(jobRow), ...sv.map(svcRow), ...pays.map(paymentRow)].join('');
    blocks += `<div class="ag-day${iso === t ? ' today' : ''}${iso < t ? ' past' : ''}"><div class="ag-head"><b>${esc(DAYS[d.getDay()].replace(/^e /, '').replace(/^./, (x) => x.toUpperCase()))}</b>
      <span>${d.getDate()} ${esc(MONTHS_SHORT[d.getMonth()])}${iso === t ? ' · sot' : ''}</span></div>
      ${items ? `<div class="list">${items}</div>` : '<div class="ag-empty">—</div>'}</div>`;
  }
  const body = `<div class="year-nav">
      <button class="icon-btn" data-action="agenda-week" data-w="${off - 1}" aria-label="Java e kaluar">${icon('back')}</button>
      <b style="font-size:16px;min-width:150px">${esc(label)}</b>
      <button class="icon-btn flip" data-action="agenda-week" data-w="${off + 1}" aria-label="Java tjetër">${icon('back')}</button></div>
    <div class="muted" style="text-align:center;margin:-4px 0 12px">${pl(nJ, 'punë', 'punë')} · ${pl(nS, 'servis', 'servise')} · ${pl(nP, 'afat pagese', 'afate pagesash')}
      ${off ? ' · <a href="#" data-action="agenda-week" data-w="0">Kjo javë</a>' : ''}</div>${blocks}`;
  return { title: 'Agjenda', back: '#/jobs', tab: 'jobs', fab: 'new-job', body };
}

/* ═══════════════ Kërkim i përgjithshëm ═══════════════ */
function viewSearch() {
  const listFn = (term) => {
    term = (term || '').toLowerCase().trim();
    if (term.length < 2) return `<div class="list"><div class="empty-line">Shkruaj të paktën 2 shkronja: klient, punë, makineri, ofertë, pagesë, artikull…</div></div>`;
    const grp = (title, rows, fn) => rows.length ? section(`${title} (${rows.length})`, `<div class="list">${rows.slice(0, 8).map(fn).join('')}</div>`) : '';
    const machines = [];
    for (const c of S.customers) for (const m of machinesOf(c)) if (match(term, m.name, m.serial, m.notes)) machines.push({ c, m });
    const out = [
      grp('Klientë', S.customers.filter((c) => match(term, c.name, c.contact, c.phone, c.email, c.address, c.nipt)), customerRow),
      grp('Makineri', machines, (x) => machineRow(x.c, x.m, true)),
      grp('Punë', S.jobs.filter((j) => match(term, j.title, cName(j.customerId), j.machine, j.description, j.workDone, j.parts, j.address)).sort(jobSort), jobRow),
      grp('Oferta', S.quotes.filter((q) => match(term, q.number, q.title, cName(q.customerId), q.proformaNo, (q.items || []).map((i) => i.desc).join(' '))), quoteRow),
      grp('Pagesa', S.payments.filter((p) => match(term, p.description, cName(p.customerId), p.notes, EXP_CATS[p.category])).sort(paymentSort), paymentRow),
      grp('Magazina', S.parts.filter((x) => match(term, x.name, x.code, x.brand, x.place)), partRow),
      grp('Katalog', (S.settings.catalog || []).filter((x) => match(term, x.name)), (x) => `<a class="row" href="#/catalog"><div class="row-main"><div class="row-title">${esc(x.name)}</div><div class="row-sub">${esc(x.unit || 'copë')}</div></div><div class="row-end"><span class="amount">${money(x.price)}</span></div></a>`),
    ].join('');
    return out || '<div class="list"><div class="empty-line">Asnjë rezultat</div></div>';
  };
  currentList = listFn;
  setTimeout(() => $('#app [data-search]')?.focus(), 60);
  return { title: 'Kërko', back: '#/home', tab: 'home', body: searchBox('Kërko në gjithë Atlas…') + `<div id="list">${listFn('')}</div>` };
}

/* ═══════════════ Eksport për kontabilistin (CSV / Excel) ═══════════════ */
function exportForm() {
  const now = new Date();
  const opts = [];
  for (let i = 0; i < 18; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    opts.push([`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, `${MONTHS[d.getMonth()].replace(/^./, (x) => x.toUpperCase())} ${d.getFullYear()}`]);
    if (i === 1) { opts.push([String(now.getFullYear()), `Gjithë viti ${now.getFullYear()}`]); opts.push([String(now.getFullYear() - 1), `Gjithë viti ${now.getFullYear() - 1}`]); }
  }
  openForm({
    title: 'Eksport për kontabilistin',
    values: { period: opts[1][0] },
    fields: [{ name: 'period', label: 'Periudha', type: 'select', options: opts, hint: 'Skedar CSV që hapet në Excel: arkëtimet dhe shpenzimet e periudhës.' }],
    onSave: (v) => () => exportCsv(v.period),
  });
}
function exportCsv(period) {
  const q = (x) => { x = String(x ?? ''); return /[;"\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const n2 = (v) => (Math.round(num(v) * 100) / 100).toFixed(2).replace('.', ',');
  const methods = { cash: 'Cash', bank: 'Bankë', other: 'Tjetër' };
  const rows = [];
  for (const p of S.payments) {
    const c = getC(p.customerId);
    const desc = p.description || getJ(p.jobId)?.title || '';
    if (isIncome(p)) {
      for (const x of payList(p)) if ((x.date || '').startsWith(period)) rows.push({ d: x.date, t: 'Arkëtim', c: c?.name, nipt: c?.nipt, desc, cat: '', m: methods[p.method] || '', inc: num(x.amount), exp: 0 });
    } else if ((p.date || '').startsWith(period)) {
      rows.push({ d: p.date, t: 'Shpenzim', c: c?.name, nipt: c?.nipt, desc, cat: EXP_CATS[p.category] || '', m: methods[p.method] || '', inc: 0, exp: num(p.amount) });
    }
  }
  if (!rows.length) { toast('Nuk ka lëvizje në këtë periudhë'); return; }
  rows.sort((a, b) => a.d.localeCompare(b.d));
  const ti = r2(sum(rows, 'inc')), te = r2(sum(rows, 'exp'));
  const cur = S.settings.currency;
  const lines = [['Data', 'Lloji', 'Klienti', 'NIPT', 'Përshkrimi', 'Kategoria', 'Mënyra', `Hyrje (${cur})`, `Dalje (${cur})`].join(';')];
  for (const r of rows) lines.push([fmtDateNum(r.d), r.t, r.c, r.nipt, r.desc, r.cat, r.m, r.inc ? n2(r.inc) : '', r.exp ? n2(r.exp) : ''].map(q).join(';'));
  lines.push('');
  lines.push(['', '', '', '', '', '', 'Totali', n2(ti), n2(te)].join(';'));
  lines.push(['', '', '', '', '', '', 'Diferenca', n2(ti - te), ''].join(';'));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' });
  sharePdf(blob, `Atlas_${period}${S.settings.companyName ? '_' + S.settings.companyName.replace(/[^\p{L}\p{N}]+/gu, '_') : ''}.csv`, 'Eksport për kontabilistin');
}

/* ═══════════════ Siguria: PIN dhe gjurmë gishti ═══════════════ */
let lockOpen = false, hiddenAt = 0, pinFails = 0, pinWaitUntil = 0;
async function sha256(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const pinHashOf = (pin) => sha256('atlas-pin:' + pin);
const Bio = () => window.Capacitor?.Plugins?.AtlasBiometric;
async function bioAvailable() { try { return NATIVE && Bio() ? !!(await Bio().isAvailable()).available : false; } catch (e) { return false; } }
/* Tastiera e PIN-it (4 shifra). onPin(pin) → true ose mesazh gabimi. */
function pinPad(opts) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'lock';
    let pin = '';
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', opts.bio ? 'bio' : '', '0', 'del'];
    el.innerHTML = `<div class="lock-box"><img class="lock-logo" src="icon-192.png" alt=""><h2>${esc(opts.title)}</h2><p class="lock-sub">${esc(opts.sub || '')}</p>
      <div class="dots"><i></i><i></i><i></i><i></i></div><p class="lock-err">&nbsp;</p>
      <div class="keys">${keys.map((k) => (k === '' ? '<span></span>' : `<button type="button" data-k="${k}" aria-label="${k === 'del' ? 'Fshi' : k === 'bio' ? 'Gjurmë gishti' : k}">${k === 'del' ? icon('back') : k === 'bio' ? icon('fingerprint') : k}</button>`)).join('')}</div>
      ${opts.cancel ? '<button type="button" class="lock-cancel" data-k="cancel">Anulo</button>' : ''}</div>`;
    const dots = () => el.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
    const err = (m) => {
      el.querySelector('.lock-err').innerHTML = m ? esc(m) : '&nbsp;';
      if (m) { const b = el.querySelector('.dots'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    };
    const close = (v) => { el.remove(); resolve(v); };
    const tryBio = async () => { try { const r = await Bio().authenticate({ title: 'Atlas' }); if (r.success) close('bio'); } catch (e) { /* përdor PIN */ } };
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      const k = b.dataset.k;
      if (k === 'cancel') return close(null);
      if (k === 'bio') return tryBio();
      if (k === 'del') { pin = pin.slice(0, -1); dots(); return; }
      if (pin.length >= 4) return;
      if (Date.now() < pinWaitUntil) { err(`Prit ${Math.ceil((pinWaitUntil - Date.now()) / 1000)} sekonda`); return; }
      pin += k; dots(); err('');
      if (pin.length === 4) {
        const r = await opts.onPin(pin);
        if (r === true) close(pin);
        else { err(r); setTimeout(() => { pin = ''; dots(); }, 300); }
      }
    });
    document.body.appendChild(el);
    if (opts.bio && opts.autoBio) setTimeout(tryBio, 350);
  });
}
async function lockApp() {
  if (lockOpen || !S.settings.pinHash) return;
  lockOpen = true;
  const bio = !!S.settings.pinBio && await bioAvailable();
  await pinPad({ title: 'Atlas', sub: 'Shkruaj PIN-in', bio, autoBio: bio, onPin: async (p) => {
    if (await pinHashOf(p) === S.settings.pinHash) { pinFails = 0; return true; }
    if (++pinFails >= 5) { pinFails = 0; pinWaitUntil = Date.now() + 30000; return 'Shumë tentativa. Prit 30 sekonda.'; }
    return 'PIN i gabuar';
  } });
  lockOpen = false;
}
async function verifyPin(sub) {
  return !!(await pinPad({ title: 'Konfirmo', sub, cancel: true, onPin: async (p) => (await pinHashOf(p) === S.settings.pinHash ? true : 'PIN i gabuar') }));
}
async function setPin() {
  if (S.settings.pinHash && !(await verifyPin('Shkruaj PIN-in aktual'))) return;
  const p1 = await pinPad({ title: 'PIN i ri', sub: 'Zgjidh 4 shifra', cancel: true, onPin: async () => true });
  if (!p1) return;
  const p2 = await pinPad({ title: 'Përsërit PIN-in', sub: 'Shkruaj të njëjtat 4 shifra', cancel: true, onPin: async (p) => (p === p1 ? true : 'Nuk përputhen. Provo përsëri.') });
  if (!p2) return;
  S.settings.pinHash = await pinHashOf(p1);
  await saveSettings(); render();
  toast('PIN u vendos. Atlas kyçet kur e lë për më shumë se 1 minutë.');
}
async function removePin() {
  if (!(await verifyPin('Shkruaj PIN-in për ta hequr'))) return;
  S.settings.pinHash = ''; S.settings.pinBio = false;
  await saveSettings(); render(); toast('PIN u hoq');
}
async function toggleBio() {
  if (S.settings.pinBio) { S.settings.pinBio = false; await saveSettings(); render(); toast('Gjurma u çaktivizua'); return; }
  if (!(await bioAvailable())) { toast('Telefoni nuk ka gjurmë gishti të regjistruar'); return; }
  const r = await Bio().authenticate({ title: 'Aktivizo gjurmën' });
  if (!r.success) return;
  S.settings.pinBio = true; await saveSettings(); render(); toast('Gjurma u aktivizua');
}

/* ═══════════════ Backup automatik (Documents/Atlas, 2 kopjet e fundit) ═══════════════ */
let autoBackupBusy = false;
async function autoBackup(force) {
  const FS = window.Capacitor?.Plugins?.Filesystem;
  if (!NATIVE || !FS || autoBackupBusy || S.settings.autoBackup === false) return false;
  if (!force && Date.now() - num(S.settings.autoBackupLast) < 20 * 3600e3) return false;
  autoBackupBusy = true;
  try {
    await FS.writeFile({ path: `Atlas/atlas-auto-${todayISO()}.json`, data: JSON.stringify(backupData()), directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
    try {
      const r = await FS.readdir({ path: 'Atlas', directory: 'DOCUMENTS' });
      const files = (r.files || []).map((f) => (typeof f === 'string' ? f : f.name)).filter((n) => /^atlas-auto-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().reverse();
      for (const old of files.slice(2)) await FS.deleteFile({ path: `Atlas/${old}`, directory: 'DOCUMENTS' });
    } catch (e) { console.warn('pastrimi i backup-eve', e); }
    S.settings.autoBackupLast = Date.now();
    S.settings.lastBackup = Date.now();
    S.settings.autoBackupErr = '';
    await saveSettings();
    return true;
  } catch (e) {
    S.settings.autoBackupErr = String(e?.message || e);
    await saveSettings();
    return false;
  } finally { autoBackupBusy = false; }
}

/* ═══════════════ Widget-i i ekranit kryesor ═══════════════ */
async function updateWidget() {
  const W = window.Capacitor?.Plugins?.AtlasWidget;
  if (!NATIVE || !W) return;
  const open = S.payments.filter((p) => dueOf(p) > 0);
  const svcs = allServices();
  const days = {};
  for (let i = 0; i < 7; i++) {
    const day = addDays(todayISO(), i);
    const jobs = S.jobs.filter((j) => isActiveJob(j) && j.date === day).sort(jobSort);
    const sv = svcs.filter((x) => x.m.svcNext === day);
    const late = S.jobs.filter((j) => isActiveJob(j) && j.date && j.date < day).length;
    const items = [...jobs.map((j) => j.title + (j.customerId ? ' – ' + cName(j.customerId) : '')), ...sv.map((x) => `Servis: ${x.m.name} – ${x.c.name}`)];
    days[day] = { label: (items.length ? `Sot: ${pl(items.length, 'punë', 'punë')}` : 'Sot: asnjë punë') + (late ? ` · ${late} pa mbyllur` : ''), items: items.slice(0, 3) };
  }
  await W.update({ json: JSON.stringify({ due: money(r2(sum(open, dueOf))), overdue: S.payments.filter(isOverdue).length, dueSub: pl(open.length, 'pagesë', 'pagesa'), days }) });
}

/* ═══════════════ Lokacioni: GPS, link, koordinata, Plus Code ═══════════════ */
const fmtGeo = (g) => (g && g.lat != null ? `${(+g.lat).toFixed(6)}, ${(+g.lng).toFixed(6)}` : '');
const hasGeo = (g) => !!(g && isFinite(g.lat) && isFinite(g.lng) && g.lat !== '' && g.lng !== '');
/* Open Location Code (Plus Code) — dekodim pa internet */
const OLC = '23456789CFGHJMPQRVWX';
function olcDecode(code) {
  code = code.toUpperCase().replace('+', '').replace(/0+$/, '');
  let lat = -90, lng = -180, res = 20;
  const pairs = Math.min(code.length, 10);
  for (let i = 0; i < pairs; i += 2) {
    lat += OLC.indexOf(code[i]) * res;
    lng += OLC.indexOf(code[i + 1]) * res;
    if (i + 2 < pairs) res /= 20;
  }
  let latH = res, lngH = res;
  for (let i = 10; i < code.length; i++) {
    latH /= 5; lngH /= 4;
    const d = OLC.indexOf(code[i]);
    lat += Math.floor(d / 4) * latH; lng += (d % 4) * lngH;
  }
  return { lat: lat + latH / 2, lng: lng + lngH / 2 };
}
function olcEncode(lat, lng) {
  // Aritmetikë me numra të plotë (si implementimi zyrtar) — pa gabime rrumbullakimi
  let la = Math.round((Math.min(90, Math.max(-90, lat)) + 90) * 8000);
  let ln = Math.round(((((lng + 180) % 360) + 360) % 360) * 8000);
  if (la >= 180 * 8000) la = 180 * 8000 - 1;
  let code = '';
  for (let i = 0; i < 5; i++) {
    code = OLC[la % 20] + OLC[ln % 20] + code;
    la = Math.floor(la / 20); ln = Math.floor(ln / 20);
  }
  return code.slice(0, 8) + '+' + code.slice(8);
}
/* Kod i shkurtër (p.sh. "7G8Q+X5 Kavajë") rikuperohet nga pika referuese (baza jote) */
function olcRecover(short, ref) {
  short = short.toUpperCase();
  const pad = 8 - short.indexOf('+');
  if (pad <= 0) return olcDecode(short);
  const res = Math.pow(20, 2 - pad / 2);
  const half = res / 2;
  const prefix = olcEncode(ref.lat, ref.lng).replace('+', '').slice(0, pad);
  const full = prefix + short.replace('+', '');
  const c = olcDecode(full.slice(0, 8) + '+' + full.slice(8));
  if (ref.lat + half < c.lat - 0 && c.lat - res >= -90) c.lat -= res; else if (ref.lat - half > c.lat && c.lat + res <= 90) c.lat += res;
  if (ref.lng + half < c.lng) c.lng -= res; else if (ref.lng - half > c.lng) c.lng += res;
  return c;
}
/* Nga teksti i ngjitur (link, koordinata, Plus Code) → {lat, lng, url} */
async function parseGeo(text) {
  text = String(text || '').trim();
  if (!text) return null;
  let t = text;
  try { t = decodeURIComponent(text); } catch (e) { /* jo i koduar */ }
  const m3 = t.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (m3) return { lat: +m3[1], lng: +m3[2], url: /^https?:/.test(text) ? text : '' };
  const m = t.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
  if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) return { lat: +m[1], lng: +m[2], url: /^https?:/.test(text) ? text : '' };
  const pc = t.match(/\b([23456789CFGHJMPQRVWX]{2,8}\+[23456789CFGHJMPQRVWX]{2,3})\b/i);
  if (pc) {
    const code = pc[1].toUpperCase();
    if (code.indexOf('+') === 8) return { ...olcDecode(code), url: '' };
    const ref = hasGeo(S.settings.baseGeo) ? S.settings.baseGeo : { lat: 41.3231, lng: 19.4414 }; // Durrës
    return { ...olcRecover(code, ref), url: '' };
  }
  // Link i shkurtër (maps.app.goo.gl) — hapet një herë për të gjetur koordinatat
  if (/^https?:\/\//.test(text)) {
    const H = window.Capacitor?.Plugins?.CapacitorHttp;
    if (NATIVE && H) {
      try {
        const r = await H.request({ url: text, method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0' } });
        const hay = decodeURIComponent((r.url || '') + ' ' + String(r.data || '').slice(0, 200000));
        const a = hay.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || hay.match(/[@=](-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/);
        if (a) return { lat: +a[1], lng: +a[2], url: text };
      } catch (e) { console.warn('link', e); }
    }
    return { lat: '', lng: '', url: text };
  }
  return undefined; // nuk u kuptua
}
async function myPosition() {
  const G = window.Capacitor?.Plugins?.Geolocation;
  if (NATIVE && G) {
    try { await G.requestPermissions(); } catch (e) { /* vazhdo */ }
    const p = await G.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    return { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
  }
  return new Promise((res, rej) => {
    if (!navigator.geolocation) { rej(new Error('Pa GPS')); return; }
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }), rej, { enableHighAccuracy: true, timeout: 20000 });
  });
}
async function fillMyPosition(el) {
  const input = document.getElementById(el.dataset.for);
  if (!input) return;
  const hint = input.closest('.field')?.querySelector('.hint');
  if (hint) hint.textContent = 'Po marr vendndodhjen…';
  el.disabled = true;
  try {
    const p = await myPosition();
    input.value = `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    if (hint) hint.textContent = `U ruajt pika GPS (saktësia ±${Math.round(p.acc || 0)} m)`;
  } catch (e) {
    if (hint) hint.textContent = 'GPS nuk u mor. Ndiz lokacionin e telefonit dhe lejo Atlas.';
    toast('GPS nuk u mor: ' + (e?.message || e));
  } finally { el.disabled = false; }
}
/* Distanca vajtje-ardhje me rrugë (përafërsisht): vija ajrore × 1,3 × 2 */
function roundTripKm(a, b) {
  if (!hasGeo(a) || !hasGeo(b)) return 0;
  const R = 6371, rad = (x) => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 1.3 * 2);
}
const locsOf = (c) => (c && Array.isArray(c.locations) ? c.locations : []);
const findLoc = (c, id) => locsOf(c).find((l) => l.id === id) || null;
/* Lokacioni i punës: i zgjedhuri → i makinerisë → kryesori i klientit */
function jobLoc(j) {
  const c = getC(j.customerId);
  if (!c) return null;
  const m = j.machineId ? findMachine(c.id, j.machineId) : null;
  return findLoc(c, j.locId) || (m && findLoc(c, m.locId)) || locsOf(c)[0] || null;
}
function navUrl(loc) {
  if (!loc) return '';
  if (hasGeo(loc)) {
    return S.settings.navApp === 'waze' ? `https://waze.com/ul?ll=${loc.lat},${loc.lng}&navigate=yes`
      : `https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`;
  }
  return loc.url || '';
}
function navLink(loc, label = 'Navigo') {
  const u = navUrl(loc);
  return u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${icon('pin')}${esc(label)}</a>` : '';
}
function locationForm(cid, loc) {
  const c = getC(cid);
  if (!c) return;
  openForm({
    title: loc ? 'Ndrysho lokacionin' : 'Lokacion i ri',
    values: loc ? { name: loc.name, geo: fmtGeo(loc) || loc.url || '' } : { name: locsOf(c).length ? '' : 'Kryesor' },
    fields: [
      { name: 'name', label: 'Emri', required: true, placeholder: 'p.sh. Fabrika Kavajë, Depoja' },
      { name: 'geo', label: 'Lokacioni', type: 'geo' },
    ],
    onSave: async (v) => {
      const g = await parseGeo(v.geo);
      if (g === undefined) { toast('Nuk e kuptova lokacionin. Ngjit linkun, koordinatat ose Plus Code.'); return false; }
      if (!g) { toast('Vendos lokacionin'); return false; }
      c.locations = locsOf(c);
      const obj = { id: loc?.id || uid(), name: v.name.trim(), lat: g.lat, lng: g.lng, url: g.url || '' };
      const i = c.locations.findIndex((x) => x.id === obj.id);
      if (i >= 0) c.locations[i] = obj; else c.locations.push(obj);
      await save('customers', c);
      toast(hasGeo(obj) ? 'Lokacioni u ruajt' : 'Linku u ruajt (pa koordinata — km nuk llogariten)');
      return render;
    },
  });
}
function locationSheet(cid, lid) {
  const c = getC(cid);
  const l = findLoc(c, lid);
  if (!l) return;
  const items = [];
  const u = navUrl(l);
  if (u) items.push({ icon: 'pin', label: `Navigo me ${S.settings.navApp === 'waze' ? 'Waze' : 'Google Maps'}`, run: () => window.open(u, '_blank') });
  if (hasGeo(l) && c.phone) items.push({ icon: 'whatsapp', label: 'Dërgo lokacionin në WhatsApp', run: () => sendWhatsAppText('', `${c.name} – ${l.name}\nhttps://maps.google.com/?q=${l.lat},${l.lng}`) });
  items.push({ icon: 'edit', label: 'Ndrysho', run: () => locationForm(cid, l) });
  if (locsOf(c)[0] !== l) items.push({ icon: 'check', label: 'Bëje kryesor', run: async () => { c.locations = [l, ...locsOf(c).filter((x) => x !== l)]; await save('customers', c); render(); } });
  items.push({ icon: 'trash', label: 'Fshi', danger: true, run: async () => { c.locations = locsOf(c).filter((x) => x !== l); await save('customers', c); render(); toast('Lokacioni u fshi'); } });
  const base = S.settings.baseGeo;
  actionSheet(`<b>${esc(l.name)}</b><div class="muted" style="margin-top:4px">${hasGeo(l) ? esc(fmtGeo(l)) : 'Vetëm link'}${hasGeo(l) && hasGeo(base) ? ` · ~${roundTripKm(base, l)} km vajtje-ardhje` : ''}</div>`, '', items);
}

/* ═══════════════ Kredia e parapaguar ═══════════════ */
const creditTopups = (c) => S.payments.filter((p) => p.customerId === c.id && p.creditTopup);
const creditUses = (c) => (Array.isArray(c.creditLog) ? c.creditLog : []);
const creditBalance = (c) => r2(sum(creditTopups(c), paidOf) - sum(creditUses(c), 'amount'));
const creditUsedForJob = (id) => r2(sum(S.customers.flatMap((c) => creditUses(c).filter((u) => u.jobId === id)), 'amount'));
const creditLow = (c) => c.creditOn && creditBalance(c) <= num(c.creditMin);
function creditCard(c) {
  const bal = creditBalance(c);
  const low = creditLow(c);
  const hist = [
    ...creditTopups(c).map((p) => ({ d: p.paidDate || p.date, t: 'Rimbushje', a: paidOf(p), plus: true })),
    ...creditUses(c).map((u) => ({ d: u.date, t: u.desc + (num(u.hours) ? ` · ${fmtNum(u.hours).replace(/,00$/, '')} orë` : ''), a: num(u.amount), plus: false, id: u.id, jobId: u.jobId })),
  ].sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 8);
  return `<div class="section"><div class="section-head"><h2>Kredi e parapaguar</h2></div>
    <div class="card pad credit${low ? ' low' : ''}"><div class="cr-top"><div><span>Kredia e mbetur</span><b>${money(bal)}</b></div>
      ${low ? `<span class="badge bad">${bal <= 0 ? 'Mbaroi' : 'E ulët'}</span>` : ''}</div>
      <div class="btn-row"><button class="btn primary" data-action="credit-topup" data-id="${c.id}">${icon('plus')} Rimbush</button>
        <button class="btn" data-action="credit-use" data-id="${c.id}">${icon('wallet')} Përdor</button>
        ${c.phone ? `<button class="btn" data-action="credit-notify" data-id="${c.id}">${icon('whatsapp')} Njofto</button>` : ''}</div></div>
    ${hist.length ? `<div class="list" style="margin-top:8px">${hist.map((h) => `<div class="row"${h.jobId ? ` data-action="go" data-to="#/job/${h.jobId}"` : ''}><div class="row-main"><div class="row-title">${esc(h.t)}</div><div class="row-sub">${esc(h.d ? fmtDate(h.d, true) : '')}</div></div>
      <div class="row-end"><span class="amount ${h.plus ? 'pos' : 'neg'}">${h.plus ? '+' : '−'}${money(h.a)}</span></div></div>`).join('')}</div>` : ''}</div>`;
}
function creditTopupForm(cid) {
  const c = getC(cid);
  openForm({
    title: 'Rimbushje kredie',
    values: { date: todayISO(), method: 'bank', amount: c.creditLastTopup || '' },
    fields: [
      { name: 'amount', label: `Shuma e paguar (${S.settings.currency})`, type: 'number', required: true },
      { name: 'date', label: 'Data', type: 'date', row: true },
      { name: 'method', label: 'Mënyra', type: 'select', options: [['cash', 'Cash'], ['bank', 'Bankë'], ['other', 'Tjetër']] },
    ],
    onSave: async (v) => {
      const a = r2(num(v.amount));
      if (!(a > 0)) { toast('Shkruaj shumën'); return false; }
      await save('payments', syncPay({ type: 'income', customerId: c.id, amount: a, description: 'Rimbushje kredie', date: v.date || todayISO(), method: v.method, paid: [{ date: v.date || todayISO(), amount: a }], creditTopup: true }));
      c.creditLastTopup = a;
      await save('customers', c);
      toast(`Kredia u rimbush · ${money(creditBalance(c))}`);
      return render;
    },
  });
}
function creditUseForm(cid) {
  const c = getC(cid);
  const rate = num(S.settings.hourRate);
  openForm({
    title: 'Përdor kredi',
    values: { date: todayISO(), desc: 'Asistencë remote' },
    fields: [
      { name: 'desc', label: 'Shërbimi', required: true, placeholder: 'p.sh. Asistencë remote PLC' },
      { name: 'hours', label: 'Orë', type: 'number', placeholder: '0', row: true },
      { name: 'amount', label: `Shuma (${S.settings.currency})`, type: 'number', hint: rate ? `Bosh = orë × ${money(rate)}` : ' ' },
      { name: 'date', label: 'Data', type: 'date' },
    ],
    onSave: async (v) => {
      const a = r2(num(v.amount) || num(v.hours) * rate);
      if (!(a > 0)) { toast('Shkruaj shumën ose orët'); return false; }
      c.creditLog = creditUses(c);
      c.creditLog.push({ id: uid(), date: v.date || todayISO(), desc: v.desc, hours: num(v.hours), amount: a });
      await save('customers', c);
      const bal = creditBalance(c);
      toast(`U zbritën ${money(a)} · mbetet ${money(bal)}`, bal <= num(c.creditMin) && c.phone ? 'Njofto klientin' : '', () => creditNotify(c.id));
      return render;
    },
  });
}
async function creditNotify(cid) {
  const c = getC(cid);
  const bal = creditBalance(c);
  const last = creditUses(c).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5)
    .map((u) => `• ${fmtDateNum(u.date)} ${u.desc}${num(u.hours) ? ` (${fmtNum(u.hours).replace(/,00$/, '')} orë)` : ''}: ${money(u.amount)}`).join('\n');
  const firm = S.settings.companyName ? `\n${S.settings.companyName}` : '';
  const text = `Përshëndetje${c.contact ? ' ' + c.contact : ''},\nkredia juaj e parapaguar për shërbimet tona është ${bal <= 0 ? 'mbaruar' : 'ulur'}: ${money(bal)}.${last ? `\n\nShërbimet e fundit:\n${last}` : ''}\n\nJu lutemi rimbushni kredinë për të vazhduar asistencën.${firm}`;
  await sendWhatsAppText(waNumber(c.phone), text);
}

/* ═══════════════ Kontrolli i ditës (në darkë) ═══════════════ */
function viewDayCheck() {
  const t = todayISO(), tm = addDays(t, 1);
  const open = S.jobs.filter((j) => isActiveJob(j) && j.date && j.date <= t).sort(jobSort);
  const closed = S.jobs.filter((j) => j.status === 'done' && j.doneDate === t);
  const got = collectedIn(t);
  const exp = S.payments.filter((p) => !isIncome(p) && p.date === t);
  const usedCredit = S.customers.flatMap((c) => creditUses(c).filter((u) => u.date === t).map((u) => ({ c, u })));
  const tomorrow = [...S.jobs.filter((j) => isActiveJob(j) && j.date === tm).sort(jobSort).map(jobRow), ...allServices().filter((x) => x.m.svcNext === tm).map(svcRow)];
  const done = S.settings.dayClosed === t;
  const step = (n, title, ok, inner) => `<div class="dc-step${ok ? ' ok' : ''}"><div class="dc-head"><span class="dc-n">${ok ? icon('check') : n}</span><b>${title}</b></div>${inner}</div>`;

  let body = `<div class="muted" style="margin:-4px 0 12px">${esc(fmtDate(t, true))} · 2 minuta për të mbyllur ditën të rregullt</div>`;
  body += step(1, 'Punët e hapura', !open.length, open.length ? `<div class="list">${open.map((j) => `<div class="dc-job">${jobRow(j)}<div class="dc-acts">
      <button class="btn sm" data-action="job-status" data-id="${j.id}" data-status="done">${icon('check')} Përfundo</button>
      <button class="btn sm" data-action="job-tomorrow" data-id="${j.id}">Shtyje nesër</button></div></div>`).join('')}</div>` : '<div class="dc-ok">Asnjë punë e hapur për sot</div>');
  const miss = closed.map((j) => ({ j, m: [!jobTotal(j) && 'çmimi', !j.workDone && 'puna e kryer', !num(j.hours) && 'orët'].filter(Boolean) })).filter((x) => x.m.length);
  body += step(2, 'Punët e mbyllura sot', closed.length && !miss.length, closed.length ? `<div class="list">${closed.map((j) => {
      const mm = miss.find((x) => x.j === j)?.m || [];
      return `<div class="dc-job">${jobRow(j)}${mm.length ? `<div class="dc-acts"><span class="dc-miss">Mungon: ${mm.join(', ')}</span><button class="btn sm" data-action="edit-job" data-id="${j.id}">${icon('edit')} Plotëso</button></div>` : ''}</div>`;
    }).join('')}</div>` : '<div class="dc-ok muted">Asnjë punë e mbyllur sot</div>');
  body += step(3, 'Paratë e ditës', false, `<div class="card"><div class="money-grid">
      <div><span>Arkëtuar sot</span><b style="color:var(--ok)">${money(got.total)}</b></div>
      <div><span>Shpenzime sot</span><b style="color:var(--bad)">${money(r2(sum(exp, 'amount')))}</b></div>
      <div><span>Kredi e përdorur</span><b>${money(r2(sum(usedCredit, (x) => x.u.amount)))}</b></div></div></div>
    <div class="btn-row"><button class="btn sm" data-action="go" data-to="#/payments?f=pending">${icon('wallet')} Regjistro arkëtim</button>
      <button class="btn sm" data-action="new-payment" data-type="expense">${icon('plus')} Shto shpenzim</button></div>`);
  body += step(4, 'Nesër', false, tomorrow.length ? `<div class="list">${tomorrow.join('')}</div>` : '<div class="dc-ok muted">Asgjë e planifikuar për nesër</div>');
  body += `<div class="btn-row" style="justify-content:center;margin-top:18px">${done
    ? `<div class="dc-closed">${icon('check')} Dita u mbyll</div>`
    : `<button class="btn primary" data-action="day-close">${icon('check')} Mbyll ditën</button>`}</div>`;
  return { title: 'Kontrolli i ditës', back: '#/home', tab: 'home', body };
}
function dayCheckFor(day) {
  const open = S.jobs.filter((j) => isActiveJob(j) && j.date && j.date <= day).length;
  const tm = S.jobs.filter((j) => isActiveJob(j) && j.date === addDays(day, 1)).length + allServices().filter((x) => x.m.svcNext === addDays(day, 1)).length;
  const parts = [];
  parts.push(open ? `${pl(open, 'punë e hapur', 'punë të hapura')} — mbylli ose shtyji` : 'Shëno orët, shpenzimet dhe arkëtimet e sotme');
  if (tm) parts.push(`Nesër: ${pl(tm, 'punë', 'punë')}`);
  return { title: 'Atlas · Kontrolli i ditës', body: parts.join('\n') };
}

/* ═══════════════ Abonimi mujor i mirëmbajtjes ═══════════════ */
const subsOf = (c) => (c && Array.isArray(c.subs) ? c.subs : []);
const monthKey = (d) => d.slice(0, 7);
const monthName = (key) => { const [y, m] = key.split('-').map(Number); return `${MONTHS[m - 1].replace(/^./, (x) => x.toUpperCase())} ${y}`; };
/* Krijon pagesat mujore që i takojnë (një herë për çdo muaj) */
async function runSubscriptions() {
  const t = todayISO();
  const cur = monthKey(t);
  let made = 0;
  for (const c of S.customers) {
    let changed = false;
    for (const sb of subsOf(c)) {
      if (!sb.active || !sb.start) continue;
      sb.done = Array.isArray(sb.done) ? sb.done : [];
      let [y, m] = sb.start.split('-').map(Number);
      for (let guard = 0; guard < 36; guard++) {
        const key = `${y}-${String(m).padStart(2, '0')}`;
        if (key > cur) break;
        const day = Math.min(28, Math.max(1, num(sb.day) || 1));
        const date = `${key}-${String(day).padStart(2, '0')}`;
        if (date > t) break;
        if (!sb.done.includes(key)) {
          await save('payments', { type: 'income', customerId: c.id, amount: num(sb.amount), description: `${sb.title} – ${monthName(key)}`,
            date, dueDate: addDays(date, num(sb.dueDays) || 10), method: 'bank', status: 'pending', paid: [], subId: sb.id, subMonth: key });
          sb.done.push(key); made++; changed = true;
        }
        m++; if (m > 12) { m = 1; y++; }
      }
    }
    if (changed) await save('customers', c);
  }
  if (made) toast(`U krijuan ${pl(made, 'pagesë abonimi', 'pagesa abonimi')}`);
  return made;
}
function subForm(cid, sb) {
  const c = getC(cid);
  if (!c) return;
  openForm({
    title: sb ? 'Ndrysho abonimin' : 'Abonim mujor',
    values: sb ? { ...sb, active: sb.active ? '1' : '0' } : { title: 'Mirëmbajtje mujore', day: 1, dueDays: 10, start: todayISO().slice(0, 7) + '-01', active: '1' },
    fields: [
      { name: 'title', label: 'Shërbimi', required: true },
      { name: 'amount', label: `Shuma çdo muaj (${S.settings.currency})`, type: 'number', required: true },
      { name: 'day', label: 'Dita e faturimit (1–28)', type: 'number', row: true },
      { name: 'dueDays', label: 'Afati i pagesës (ditë)', type: 'number' },
      { name: 'start', label: 'Fillon nga', type: 'date', row: true },
      { name: 'active', label: 'Statusi', type: 'select', options: [['1', 'Aktiv'], ['0', 'Pezulluar']] },
    ],
    onSave: async (v) => {
      c.subs = subsOf(c);
      const obj = { ...(sb || {}), id: sb?.id || uid(), title: v.title, amount: num(v.amount), day: Math.min(28, Math.max(1, Math.round(num(v.day) || 1))),
        dueDays: Math.max(0, Math.round(num(v.dueDays) || 10)), start: (v.start || todayISO()).slice(0, 7), active: v.active === '1', done: sb?.done || [] };
      const i = c.subs.findIndex((x) => x.id === obj.id);
      if (i >= 0) c.subs[i] = obj; else c.subs.push(obj);
      await save('customers', c);
      await runSubscriptions();
      toast(sb ? 'U ruajt' : 'Abonimi u shtua');
      return render;
    },
  });
}
function subSheet(cid, sid) {
  const c = getC(cid);
  const sb = subsOf(c).find((x) => x.id === sid);
  if (!sb) return;
  const pays = S.payments.filter((p) => p.subId === sid);
  actionSheet(`<b>${esc(sb.title)}</b><span class="amount">${money(sb.amount)} / muaj</span>
    <div class="muted" style="margin-top:4px">Çdo muaj më ${sb.day} · ${pl(pays.length, 'pagesë e krijuar', 'pagesa të krijuara')} · mbetur ${money(r2(sum(pays, dueOf)))}</div>`, '', [
    { icon: 'edit', label: 'Ndrysho', run: () => subForm(cid, sb) },
    { icon: sb.active ? 'close' : 'check', label: sb.active ? 'Pezullo abonimin' : 'Aktivizo abonimin', run: async () => { sb.active = !sb.active; await save('customers', c); if (sb.active) await runSubscriptions(); render(); } },
    { icon: 'trash', label: 'Fshi abonimin (pagesat mbeten)', danger: true, run: async () => { c.subs = subsOf(c).filter((x) => x !== sb); await save('customers', c); render(); toast('Abonimi u fshi'); } },
  ]);
}
function subsSection(c) {
  const subs = subsOf(c);
  return `<div class="section"><div class="section-head"><h2>Abonim mujor</h2><button class="link" data-action="sub-new" data-id="${c.id}">${icon('plus')} Shto</button></div>
    ${subs.length ? `<div class="list">${subs.map((sb) => `<div class="row" data-action="sub-open" data-id="${c.id}" data-sub="${sb.id}"><div class="avatar sm">${icon('repeat')}</div>
      <div class="row-main"><div class="row-title">${esc(sb.title)}</div><div class="row-sub">Çdo muaj më ${sb.day} · nga ${esc(monthName(sb.start))}</div></div>
      <div class="row-end"><span class="amount">${money(sb.amount)}</span>${sb.active ? badge('Aktiv', 'ok') : badge('Pezulluar', 'neutral')}</div></div>`).join('')}</div>`
      : '<div class="list"><div class="empty-line">Klienti paguan një shumë fikse çdo muaj? Shto abonimin dhe pagesa krijohet vetë.</div></div>'}</div>`;
}

/* ═══════════════ Magazina e pjesëve ═══════════════ */
const numIn = (v) => {
  let t = String(v ?? '').trim().replace(/\s|[A-Za-z€$]/g, '');
  if (t.includes('.') && t.includes(',')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (t.includes(',')) t = t.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return isFinite(n) ? n : 0;
};
const getPart = (id) => S.parts.find((x) => x.id === id);
const partLow = (p) => num(p.qty) <= 0 || (num(p.min) > 0 && num(p.qty) <= num(p.min));
const fmtQty = (n) => fmtNum(n).replace(/,00$/, '');
function partRow(p) {
  const sub = [p.code, p.brand, p.place ? 'Rafti ' + p.place : ''].filter(Boolean).join(' · ');
  const q = num(p.qty);
  return `<div class="row" data-action="part-open" data-id="${p.id}"><div class="row-main"><div class="row-title">${esc(p.name)}</div>${sub ? `<div class="row-sub">${esc(sub)}</div>` : ''}</div>
    <div class="row-end"><span class="amount ${q <= 0 ? 'neg' : partLow(p) ? 'warn' : ''}">${fmtQty(q)} ${esc(p.unit || 'copë')}</span>${q <= 0 ? badge('Mbaroi', 'bad') : partLow(p) ? badge('Pak', 'warn') : ''}</div></div>`;
}
function viewStock(q) {
  const f = q.f || 'all';
  const listFn = (term) => {
    term = (term || '').toLowerCase().trim();
    let rows = S.parts.filter((p) => (f === 'low' ? partLow(p) : true) && match(term, p.name, p.code, p.brand, p.place, p.notes));
    rows.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    if (!S.parts.length) return `<div class="empty">${icon('box')}<h3>Magazina është bosh</h3><p>Shto pjesët që ke gjendje. Mund t'i ngjitësh të gjitha njëherësh nga Excel ose nga një listë.</p>
      <div class="btn-row" style="justify-content:center"><button class="btn primary" data-action="invoice-import">${icon('doc')} Faturë PDF</button><button class="btn" data-action="stock-import">${icon('upload')} Importo listë</button><button class="btn" data-action="part-new">${icon('plus')} Një pjesë</button></div></div>`;
    if (!rows.length) return `<div class="list"><div class="empty-line">${term ? 'Asnjë rezultat' : 'Asgjë me stok të ulët'}</div></div>`;
    return `<div class="list">${rows.slice(0, 300).map(partRow).join('')}</div>${rows.length > 300 ? `<div class="muted" style="text-align:center;margin-top:8px">+${rows.length - 300} të tjera — kërko për t'i parë</div>` : ''}`;
  };
  currentList = listFn;
  const low = S.parts.filter(partLow).length;
  const value = r2(sum(S.parts, (p) => Math.max(0, num(p.qty)) * num(p.cost)));
  let body = '';
  if (S.parts.length) {
    body += `<div class="card"><div class="money-grid"><div><span>Artikuj</span><b>${S.parts.length}</b></div>
      <div><span>Vlera e stokut</span><b>${money(value)}</b></div><div><span>Pak / mbaruar</span><b style="color:${low ? 'var(--warn)' : 'inherit'}">${low}</b></div></div></div>
      <div class="btn-row"><button class="btn primary" data-action="invoice-import">${icon('doc')} Faturë blerjeje (PDF)</button><button class="btn" data-action="stock-import">${icon('upload')} Importo listë</button></div>
      <div class="btn-row" style="margin-top:6px"><button class="btn" data-action="stock-export">${icon('download')} Eksporto inventarin</button><button class="btn" data-action="go" data-to="#/warranty">${icon('shield')} Garancitë</button></div>`;
    body += chips('stock', f, [['all', 'Të gjitha'], ['low', `Pak në stok${low ? ' (' + low + ')' : ''}`]]) + searchBox('Kërko pjesë, kod, markë, raft…');
  }
  body += `<div id="list">${listFn('')}</div>`;
  return { title: 'Magazina', tab: 'stock', fab: 'part-new', body };
}
function partForm(p) {
  openForm({
    title: p ? 'Ndrysho pjesën' : 'Pjesë e re',
    values: p ? { ...p } : { unit: 'copë', qty: '', warrantyMonths: 12 },
    fields: [
      { name: 'name', label: 'Emri', required: true, placeholder: 'p.sh. Sensor induktiv Lanbao M18 PNP' },
      { name: 'code', label: 'Kodi / artikulli', placeholder: 'p.sh. LR18XBF08DPOY', row: true },
      { name: 'brand', label: 'Marka' },
      { name: 'qty', label: 'Sasia gjendje', type: 'number', placeholder: '0', row: true },
      { name: 'unit', label: 'Njësia' },
      { name: 'min', label: 'Paralajmëro kur bie në', type: 'number', placeholder: 'p.sh. 2', row: true },
      { name: 'place', label: 'Rafti / vendi' },
      { name: 'cost', label: `Çmimi i blerjes (${S.settings.currency})`, type: 'number', row: true },
      { name: 'price', label: `Çmimi i shitjes (${S.settings.currency})`, type: 'number' },
      { name: 'warrantyMonths', label: 'Garancia kur montohet (muaj)', type: 'number', hint: '0 = pa garanci' },
      { name: 'notes', label: 'Shënime', type: 'textarea', rows: 2 },
    ],
    onSave: async (v) => {
      const obj = Object.assign(p ? { ...p } : {}, v, { qty: num(v.qty), min: num(v.min), cost: num(v.cost), price: num(v.price), warrantyMonths: num(v.warrantyMonths) });
      await save('parts', obj);
      toast(p ? 'U ruajt' : 'Pjesa u shtua');
      return render;
    },
  });
}
function partSheet(id) {
  const p = getPart(id);
  if (!p) return;
  const uses = S.jobs.filter((j) => (j.used || []).some((u) => u.partId === id)).sort((a, b) => (jobDoneDate(b) || '').localeCompare(jobDoneDate(a) || ''));
  const head = `<b>${esc(p.name)}</b><span class="amount ${partLow(p) ? 'warn' : ''}">${fmtQty(p.qty)} ${esc(p.unit || 'copë')}</span>
    <div class="muted" style="margin-top:4px">${[p.code, p.brand, p.place ? 'Rafti ' + p.place : '', num(p.price) ? 'Shitje ' + money(p.price) : '', num(p.cost) ? 'Blerje ' + money(p.cost) : ''].filter(Boolean).map(esc).join(' · ')}</div>`;
  const mv = (p.moves || []).slice(-6).reverse();
  const body = (mv.length ? `<div class="moves">${mv.map((m) => `<div><span>${esc(fmtDateNum(m.d))}</span><span class="grow">${esc(m.why || (m.q > 0 ? 'Hyrje' : 'Dalje'))}</span><b class="${m.q > 0 ? 'pos' : 'neg'}">${m.q > 0 ? '+' : ''}${fmtQty(m.q)}</b></div>`).join('')}</div>` : '')
    + (uses.length ? `<div class="muted" style="font-size:13px;padding:4px 0 8px">Përdorur te: ${uses.slice(0, 4).map((j) => esc(j.title) + (j.customerId ? ' (' + esc(cName(j.customerId)) + ')' : '')).join(', ')}${uses.length > 4 ? '…' : ''}</div>` : '');
  actionSheet(head, body, [
    { icon: 'plus', label: 'Shto sasi (blerje / hyrje)', run: () => stockMoveForm(p, +1) },
    { icon: 'close', label: 'Hiq sasi (dëmtuar / përdorim)', run: () => stockMoveForm(p, -1) },
    { icon: 'edit', label: 'Ndrysho', run: () => partForm(p) },
    { icon: 'trash', label: 'Fshi nga magazina', danger: true, run: () => removeRecords([{ store: 'parts', obj: p }], 'Pjesa u fshi') },
  ]);
}
function stockMoveForm(p, dir) {
  const fields = [{ name: 'qty', label: dir > 0 ? 'Sa hyjnë' : 'Sa dalin', type: 'number', required: true },
    { name: 'why', label: 'Arsyeja', placeholder: dir > 0 ? 'p.sh. Blerje te furnitori' : 'p.sh. E dëmtuar, përdorim në punëtori' }];
  if (dir > 0) fields.push(
    { name: 'cost', label: `Çmimi i blerjes për njësi (${S.settings.currency})`, type: 'number' },
    { name: 'expense', label: 'Regjistro edhe si shpenzim', type: 'select', options: [['1', 'Po — shpenzim "Pjesë / materiale"'], ['0', 'Jo']] },
  );
  openForm({
    title: dir > 0 ? 'Hyrje në magazinë' : 'Dalje nga magazina',
    values: { cost: num(p.cost) || '', expense: num(p.cost) ? '1' : '0' },
    fields,
    onSave: async (v) => {
      const q = num(v.qty);
      if (dir > 0 && num(v.cost)) p.cost = num(v.cost);
      await stockMove(p, dir * q, v.why || (dir > 0 ? 'Hyrje' : 'Dalje'));
      if (dir > 0 && v.expense === '1' && num(v.cost)) {
        await save('payments', { type: 'expense', amount: r2(q * num(v.cost)), description: `Blerje: ${fmtQty(q)} × ${p.name}`, category: 'parts', date: todayISO(), method: 'cash', status: 'paid', paid: [], partId: p.id });
      }
      toast(`${p.name}: ${fmtQty(p.qty)} ${p.unit || 'copë'} gjendje`);
      return render;
    },
  });
}
/* Importi i gjithë stokut: ngjit nga Excel (kolona) ose listë e thjeshtë */
function parseStockList(text) {
  const out = [];
  for (let line of String(text || '').split(/\r?\n/)) {
    line = line.trim();
    if (!line) continue;
    let cols;
    if (line.includes('\t')) cols = line.split('\t');
    else if (line.includes(';')) cols = line.split(';');
    else {
      const m1 = line.match(/^(\d+(?:[.,]\d+)?)\s*[x×*]\s*(.+)$/i);
      const m2 = line.match(/^(.+?)\s*[-–:]\s*(\d+(?:[.,]\d+)?)\s*(copë|cope|pcs|cp|m|kg|l)?\.?$/i);
      cols = m1 ? [m1[2], m1[1]] : m2 ? [m2[1], m2[2]] : [line, '1'];
    }
    cols = cols.map((x) => x.trim().replace(/^"|"$/g, ''));
    if (!cols[0] || /^(emri|name|përshkrimi|pershkrimi|artikulli)$/i.test(cols[0])) continue;
    out.push({ name: cols[0], qty: cols[1] !== undefined && cols[1] !== '' ? numIn(cols[1]) : 1, code: cols[2] || '', cost: numIn(cols[3]), price: numIn(cols[4]), min: numIn(cols[5]) });
  }
  return out;
}
function stockImportForm() {
  openForm({
    title: 'Importo pjesët',
    saveLabel: 'Vazhdo',
    values: {},
    fields: [
      { name: 'list', label: 'Ngjit listën', type: 'textarea', rows: 10, placeholder: 'Sensor induktiv M18\t10\tLR18XB\t1200\t2700\t2\nRele 24VDC; 20\n5 x Kontaktor 9A\nKabllo 3x1.5 - 100' },
      { name: 'file', label: 'ose zgjidh një skedar CSV / TXT', type: 'filetext' },
    ],
    onSave: (v) => {
      const rows = parseStockList(v.list);
      if (!rows.length) { toast('Nuk u gjet asnjë rresht'); return false; }
      return () => stockImportCommit(rows);
    },
  });
  const box = document.querySelector('.sheet-wrap:last-of-type [data-field="list"]');
  if (box) box.insertAdjacentHTML('beforeend', `<div class="hint">Nga Excel: zgjidh kolonat <b>Emri | Sasia | Kodi | Çmimi blerje | Çmimi shitje | Min</b> (vetëm Emri është i detyrueshëm), Kopjo dhe Ngjit këtu. Ose shkruaj një për rresht: "5 x Kontaktor 9A".</div>`);
}
async function stockImportCommit(rows) {
  const byCode = new Map(), byName = new Map();
  for (const p of S.parts) { if (p.code) byCode.set(normName(p.code), p); byName.set(normName(p.name), p); }
  let nNew = 0, nUpd = 0;
  const plan = rows.map((r) => {
    const ex = (r.code && byCode.get(normName(r.code))) || byName.get(normName(r.name));
    if (ex) nUpd++; else nNew++;
    return { r, ex };
  });
  const ok = await confirmDialog('Shto në magazinë?', `${pl(rows.length, 'rresht', 'rreshta')}: ${pl(nNew, 'pjesë e re', 'pjesë të reja')}${nUpd ? `, ${nUpd} ekzistuese (u shtohet sasia)` : ''}.\nSasia gjithsej: ${fmtQty(sum(rows, 'qty'))}.`, 'Shto');
  if (!ok) return;
  for (const { r, ex } of plan) {
    if (ex) {
      if (r.cost) ex.cost = r.cost; if (r.price) ex.price = r.price; if (r.min) ex.min = r.min; if (r.code && !ex.code) ex.code = r.code;
      await stockMove(ex, r.qty, 'Import liste');
    } else {
      const p = await save('parts', { name: r.name, code: r.code, qty: 0, unit: 'copë', cost: r.cost, price: r.price, min: r.min, warrantyMonths: 12 });
      await stockMove(p, r.qty, 'Gjendja fillestare');
      byName.set(normName(p.name), p); if (p.code) byCode.set(normName(p.code), p);
    }
  }
  render();
  toast(`U shtuan ${nNew} të reja${nUpd ? ` · ${nUpd} u përditësuan` : ''}`);
}
function stockExport() {
  const q = (x) => { x = String(x ?? ''); return /[;"\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const n2 = (v) => (Math.round(num(v) * 100) / 100).toFixed(2).replace('.', ',');
  const lines = ['Emri;Sasia;Kodi;Çmimi blerje;Çmimi shitje;Min;Njësia;Marka;Rafti'];
  for (const p of [...S.parts].sort((a, b) => (a.name || '').localeCompare(b.name || ''))) {
    lines.push([p.name, fmtQty(p.qty), p.code, n2(p.cost), n2(p.price), fmtQty(p.min || 0), p.unit, p.brand, p.place].map(q).join(';'));
  }
  sharePdf(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' }), `Magazina_${todayISO()}.csv`, 'Magazina');
}

/* ═══════════════ Pjesët te puna + garancia ═══════════════ */
const jobUsed = (j) => (Array.isArray(j.used) ? j.used : []);
const jobPartsTotal = (j) => r2(sum(jobUsed(j), (u) => num(u.qty) * num(u.price)));
const jobPartsCost = (j) => r2(sum(jobUsed(j), (u) => num(u.qty) * num(u.cost)));
const warrantyUntil = (j, u) => (num(u.wMonths) > 0 ? addMonths(jobDoneDate(j) || u.added || todayISO(), u.wMonths) : '');
function allWarranties() {
  const out = [];
  for (const j of S.jobs) {
    if (j.status === 'cancelled') continue;
    for (const u of jobUsed(j)) { const until = warrantyUntil(j, u); if (until) out.push({ j, u, until }); }
  }
  return out.sort((a, b) => a.until.localeCompare(b.until));
}
function warrantyBadge(until) {
  const d = daysBetween(todayISO(), until);
  if (d < 0) return badge('Skaduar', 'neutral');
  if (d <= 30) return badge(`Skadon pas ${pl(d, 'dite', 'ditësh')}`, d <= 7 ? 'bad' : 'warn');
  return badge('Deri ' + fmtDate(until), 'ok');
}
function warrantyRow({ j, u, until }) {
  return `<a class="row" href="#/job/${j.id}"><div class="avatar sm">${icon('shield')}</div><div class="row-main"><div class="row-title">${fmtQty(u.qty)} × ${esc(u.name)}</div>
    <div class="row-sub">${esc([cName(j.customerId), j.machine, 'montuar ' + (jobDoneDate(j) ? fmtDate(jobDoneDate(j)) : '')].filter(Boolean).join(' · '))}</div></div><div class="row-end">${warrantyBadge(until)}</div></a>`;
}
function viewWarranty() {
  const all = allWarranties();
  const t = todayISO();
  const soon = all.filter((x) => x.until >= t && daysBetween(t, x.until) <= 30);
  const active = all.filter((x) => daysBetween(t, x.until) > 30);
  const expired = all.filter((x) => x.until < t).reverse().slice(0, 30);
  let body = '';
  if (!all.length) body = `<div class="empty">${icon('shield')}<h3>Asnjë garanci ende</h3><p>Kur shton pjesë te një punë (Puna → Pjesët e përdorura → Shto), garancia ndiqet vetë dhe të njofton 7 ditë para se të skadojë.</p></div>`;
  else {
    body += `<div class="notice info">${icon('bell')}<div class="grow">Njoftimi vjen <b>7 ditë para</b> dhe ditën kur skadon garancia.</div></div>`;
    if (soon.length) body += section('Skadon brenda 30 ditëve', `<div class="list">${soon.map(warrantyRow).join('')}</div>`);
    if (active.length) body += section('Aktive', `<div class="list">${active.map(warrantyRow).join('')}</div>`);
    if (expired.length) body += section('Të skaduara', `<div class="list">${expired.map(warrantyRow).join('')}</div>`);
  }
  return { title: 'Garancitë', back: '#/stock', tab: 'stock', body };
}
function usedSection(j) {
  const used = jobUsed(j);
  return `<div class="section"><div class="section-head"><h2>Pjesët e përdorura</h2><button class="link" data-action="job-part-add" data-id="${j.id}">${icon('plus')} Shto</button></div>
    ${used.length ? `<div class="list">${used.map((u) => {
      const until = warrantyUntil(j, u);
      return `<div class="row" data-action="job-part-open" data-id="${j.id}" data-key="${u.key}"><div class="row-main"><div class="row-title">${fmtQty(u.qty)} × ${esc(u.name)}</div>
        <div class="row-sub">${[u.fromQuote ? 'nga oferta' : num(u.price) ? money(r2(num(u.qty) * num(u.price))) : 'pa çmim', u.partId ? 'nga magazina' : 'jashtë magazinës'].join(' · ')}</div></div>
        <div class="row-end">${until ? warrantyBadge(until) : ''}</div></div>`;
    }).join('')}</div>` : '<div class="list"><div class="empty-line">Shto pjesët nga magazina — zbriten nga stoku, shtohen te çmimi dhe ndiqet garancia</div></div>'}</div>`;
}
/* Zgjedhësi me kërkim (për magazinën) */
function pickFromList({ title, items, onPick, extra }) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="sheet-head"><button class="btn ghost" type="button" data-close>Anulo</button><h2>${esc(title)}</h2><span style="width:64px"></span></div>
    <div class="sheet-body"><label class="search">${icon('search')}<input type="search" placeholder="Kërko…" autocomplete="off"></label><div class="pick-list"></div>${extra || ''}</div></div>`;
  const listEl = $('.pick-list', wrap);
  const draw = (term) => {
    const rows = items(term.toLowerCase().trim());
    listEl.innerHTML = rows.length ? `<div class="list">${rows.slice(0, 60).map((r) => `<button type="button" class="row pick" data-pick="${esc(r.id)}"><div class="row-main"><div class="row-title">${esc(r.title)}</div>${r.sub ? `<div class="row-sub">${esc(r.sub)}</div>` : ''}</div><div class="row-end">${r.end || ''}</div></button>`).join('')}</div>`
      : '<div class="list"><div class="empty-line">Asnjë rezultat</div></div>';
  };
  $('input', wrap).addEventListener('input', (e) => draw(e.target.value));
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    const b = e.target.closest('[data-pick]');
    if (b) closeSheet(() => onPick(b.dataset.pick));
  });
  draw('');
  openSheetEl(wrap);
  setTimeout(() => $('input', wrap).focus({ preventScroll: true }), 250);
}
function jobPartAdd(jid) {
  const j = getJ(jid);
  if (!j) return;
  pickFromList({
    title: 'Pjesë nga magazina',
    items: (t) => [{ id: '__free', title: '＋ Pjesë jashtë magazinës', sub: 'E blerë posaçërisht për këtë punë' },
      ...S.parts.filter((p) => match(t, p.name, p.code, p.brand, p.place))
        .sort((a, b) => (num(b.qty) > 0) - (num(a.qty) > 0) || (a.name || '').localeCompare(b.name || ''))
        .map((p) => ({ id: String(p.id), title: p.name, sub: [p.code, num(p.price) ? money(p.price) : '', num(p.qty) > 0 ? '' : 's\'ka gjendje'].filter(Boolean).join(' · '), end: `<span class="amount ${num(p.qty) <= 0 ? 'neg' : partLow(p) ? 'warn' : ''}">${fmtQty(p.qty)}</span>` }))],
    onPick: (id) => jobPartForm(j, id === '__free' ? null : getPart(Number(id))),
  });
}
function jobPartForm(j, p) {
  openForm({
    title: p ? p.name : 'Pjesë jashtë magazinës',
    values: { qty: 1, price: p ? num(p.price) || '' : '', cost: p ? num(p.cost) || '' : '', wMonths: p ? num(p.warrantyMonths) : 12, name: '' },
    fields: [
      ...(p ? [] : [{ name: 'name', label: 'Emri i pjesës', required: true }]),
      { name: 'qty', label: `Sasia${p ? ` (gjendje ${fmtQty(p.qty)})` : ''}`, type: 'number', required: true, row: true },
      { name: 'price', label: `Çmimi për klientin (${S.settings.currency})`, type: 'number' },
      { name: 'cost', label: `Kostoja ime (${S.settings.currency})`, type: 'number', row: true },
      { name: 'wMonths', label: 'Garancia (muaj)', type: 'number', hint: '0 = pa garanci' },
    ],
    onSave: async (v) => {
      const q = num(v.qty);
      if (p && q > num(p.qty) && !(await confirmDialog('Stoku nuk mjafton', `Ke ${fmtQty(p.qty)} ${p.unit || 'copë'}. Vazhdo? Stoku do dalë negativ.`, 'Vazhdo'))) return false;
      j.used = jobUsed(j);
      j.used.push({ key: uid(), partId: p ? p.id : null, name: p ? p.name : v.name, unit: p?.unit || 'copë', qty: q, price: num(v.price), cost: num(v.cost), wMonths: num(v.wMonths), added: todayISO() });
      await save('jobs', j);
      if (p) await stockMove(p, -q, `Punë: ${j.title}`, 'job:' + j.id);
      toast(p ? `${fmtQty(q)} × ${p.name} — mbeten ${fmtQty(p.qty)}` : 'Pjesa u shtua');
      return render;
    },
  });
}
function jobPartOpen(jid, key) {
  const j = getJ(jid);
  const u = jobUsed(j).find((x) => x.key === key);
  if (!u) return;
  const until = warrantyUntil(j, u);
  actionSheet(`<b>${fmtQty(u.qty)} × ${esc(u.name)}</b>${num(u.price) ? `<span class="amount">${money(r2(num(u.qty) * num(u.price)))}</span>` : ''}
    <div class="muted" style="margin-top:4px">${until ? `Garancia deri ${esc(fmtDate(until, true))}` : 'Pa garanci'}</div>`, '', [
    { icon: 'trash', label: u.partId ? 'Hiq (kthehet në magazinë)' : 'Hiq', danger: true, run: async () => {
      j.used = jobUsed(j).filter((x) => x !== u);
      await save('jobs', j);
      const p = u.partId ? getPart(u.partId) : null;
      if (p) await stockMove(p, num(u.qty), `Kthim nga puna: ${j.title}`, 'job:' + j.id);
      render(); toast(p ? 'U kthye në magazinë' : 'U hoq');
    } },
  ]);
}

/* ═══════════════ Firma e klientit në ekran ═══════════════ */
function signaturePad(jid) {
  const j = getJ(jid);
  if (!j) return;
  const c = getC(j.customerId);
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-label="Firma e klientit"><div class="sheet-head"><button class="btn ghost" type="button" data-close>Anulo</button><h2>Firma e klientit</h2><button class="btn primary" type="button" data-save>Ruaj</button></div>
    <div class="sheet-body"><div class="field"><label for="sig_name">Emri i klientit</label><input id="sig_name" type="text" value="${esc(j.sign?.name || c?.contact || '')}" placeholder="Emri, mbiemri" autocomplete="off"></div>
    <div class="sig-box"><canvas></canvas><div class="sig-line">Firmoni këtu</div></div>
    <div class="sig-acts"><span class="muted">Konfirmoj që punimet u kryen sipas raportit.</span><button type="button" class="btn sm" data-clear>Fshi</button></div></div></div>`;
  const cv = $('canvas', wrap);
  const ctx = cv.getContext('2d');
  let drawing = false, strokes = 0, last = null;
  const size = () => {
    const r = cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2a5b';
  };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', (e) => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.arc(last.x, last.y, 1.1, 0, Math.PI * 2); ctx.fill(); strokes++; e.preventDefault(); });
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.beginPath(); ctx.moveTo(last.x, last.y);
    ctx.quadraticCurveTo(last.x, last.y, (last.x + p.x) / 2, (last.y + p.y) / 2); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p; e.preventDefault();
  });
  const end = () => { drawing = false; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  $('[data-clear]', wrap).onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); strokes = 0; };
  $('[data-close]', wrap).onclick = () => closeSheet();
  $('[data-save]', wrap).onclick = async () => {
    if (!strokes) { toast('Klienti nuk ka firmosur ende'); return; }
    const name = $('#sig_name', wrap).value.trim();
    // Zvogëlohet dhe ruhet si PNG e vogël
    const out = document.createElement('canvas');
    const w = 600, h = Math.round(600 * cv.height / cv.width);
    out.width = w; out.height = h;
    out.getContext('2d').drawImage(cv, 0, 0, w, h);
    j.sign = { img: out.toDataURL('image/png'), name, at: todayISO() };
    await save('jobs', j);
    closeSheet(() => { render(); toast('Firma u ruajt — del te raporti i ndërhyrjes'); });
  };
  openSheetEl(wrap);
  requestAnimationFrame(size);
}

/* ═══════════════ Lëvizjet e magazinës (hyrje / dalje me historik) ═══════════════ */
async function stockMove(p, delta, why, ref) {
  p.qty = r2(num(p.qty) + delta);
  p.moves = Array.isArray(p.moves) ? p.moves : [];
  p.moves.push({ d: todayISO(), q: r2(delta), why: why || '', ref: ref || '' });
  if (p.moves.length > 150) p.moves = p.moves.slice(-150);
  return save('parts', p);
}

/* ═══════════════ Importi i faturës së blerjes (PDF) ═══════════════ */
function pickInvoiceFile() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'application/pdf,.pdf';
  inp.onchange = async () => { const f = inp.files[0]; if (f) importInvoiceBuffer(await f.arrayBuffer(), f.name); };
  inp.click();
}
async function importInvoiceBuffer(buf, fileName) {
  toast('Po lexoj faturën…');
  let inv;
  try { inv = await readInvoicePdf(buf); }
  catch (e) { console.error(e); toast('PDF nuk u lexua: ' + (e?.message || e)); return; }
  if (inv.scanned) {
    toast('Kjo faturë është foto (skanim) — s\'ka tekst për t\'u lexuar. Shtoji rreshtat me dorë.');
    inv = { supplier: '', number: '', date: todayISO(), total: 0, lines: [] };
  } else if (!inv.lines.length) toast('Nuk gjeta rreshta materialesh — kontrollo dhe shtoji me dorë');
  $$('.toast').forEach((t) => t.remove());
  if (location.hash.split('?')[0] !== '#/stock') location.hash = '#/stock';
  setTimeout(() => invoiceReview(inv, fileName), 80);
}
/* Artikujt ekzistues më të ngjashëm me rreshtin e faturës */
function matchParts(line) {
  const toks = (x) => new Set(normName(x).replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter((t) => t.length > 1));
  const lt = toks(line.name);
  const out = [];
  for (const p of S.parts) {
    let sc = 0;
    if (line.code && p.code && normName(line.code) === normName(p.code)) sc = 100;
    else if (normName(line.name) === normName(p.name)) sc = 95;
    else {
      const pt = toks(p.name);
      const inter = [...lt].filter((t) => pt.has(t)).length;
      sc = Math.round(80 * inter / Math.max(1, new Set([...lt, ...pt]).size));
      if (line.code && normName(p.name).includes(normName(line.code))) sc = Math.max(sc, 90);
    }
    if (sc >= 35) out.push({ p, sc });
  }
  return out.sort((a, b) => b.sc - a.sc).slice(0, 4);
}
function invoiceReview(inv, fileName) {
  const dup = inv.number && S.payments.find((p) => p.invoiceNo && normName(p.invoiceNo) === normName(inv.number) && (!inv.supplier || normName(p.supplier || '') === normName(inv.supplier)));
  const lineHtml = (l, i) => {
    const ms = matchParts(l);
    const best = ms[0] && ms[0].sc >= 60 ? ms[0].p.id : '';
    return `<div class="inv-line" data-i="${i}">
      <label class="inv-chk"><input type="checkbox" data-k="on" checked><textarea data-k="name" rows="1">${esc(l.name)}</textarea></label>
      <div class="inv-grid">
        <div><div class="mini">Sasia</div><input data-k="qty" inputmode="decimal" value="${esc(String(l.qty).replace('.', ','))}"></div>
        <div><div class="mini">Njësia</div><input data-k="unit" value="${esc(l.unit || 'copë')}"></div>
        <div><div class="mini">Kosto / njësi</div><input data-k="cost" inputmode="decimal" data-net="${l.price}" data-vat="${l.vat || 0}" value=""></div>
      </div>
      <div class="inv-match"><select data-k="part">
        <option value="">＋ Artikull i ri në magazinë</option>
        ${ms.map((m) => `<option value="${m.p.id}"${m.p.id === best ? ' selected' : ''}>→ ${esc(m.p.name)} (gjendje ${fmtQty(m.p.qty)})</option>`).join('')}
      </select>${l.code ? `<span class="muted">Kodi: ${esc(l.code)}</span>` : ''}<input type="hidden" data-k="code" value="${esc(l.code || '')}"></div></div>`;
  };
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-label="Faturë blerjeje"><div class="sheet-head"><button class="btn ghost" type="button" data-close>Anulo</button><h2>Faturë blerjeje</h2><button class="btn primary" type="button" data-save>Shto</button></div>
    <div class="sheet-body">
      ${fileName ? `<div class="muted" style="margin-bottom:8px">${icon('doc')} ${esc(fileName)}</div>` : ''}
      ${dup ? `<div class="notice warn">${icon('bell')}<div class="grow">Kjo faturë duket e importuar më ${esc(fmtDate(dup.date, true))}. Kontrollo para se ta shtosh përsëri.</div></div>` : ''}
      <div class="field-row"><div class="field"><label>Furnitori</label><input data-h="supplier" value="${esc(inv.supplier || '')}"></div>
        <div class="field"><label>Nr. i faturës</label><input data-h="number" value="${esc(inv.number || '')}"></div></div>
      <div class="field-row"><div class="field"><label>Data</label><input type="date" data-h="date" value="${esc(inv.date || todayISO())}"></div>
        <div class="field"><label>Totali i faturës (${esc(S.settings.currency)})</label><input data-h="total" inputmode="decimal" value="${inv.total ? esc(String(inv.total).replace('.', ',')) : ''}"></div></div>
      <div class="field-row"><div class="field"><label>Kostoja e materialeve</label><select data-h="vatmode"><option value="vat">Me TVSH (sa pagova)</option><option value="net">Pa TVSH</option></select></div>
        <div class="field"><label>Regjistro shpenzimin</label><select data-h="expense"><option value="1">Po — "Pjesë / materiale"</option><option value="0">Jo</option></select></div></div>
      <div class="form-group-title">Materialet (${inv.lines.length}) — kontrollo dhe ndrysho nëse duhet</div>
      <div class="inv-lines">${inv.lines.map(lineHtml).join('')}</div>
      <button type="button" class="btn block" data-addline>${icon('plus')} Shto rresht</button>
      <div class="inv-sum muted"></div>
    </div></div>`;
  const linesEl = $('.inv-lines', wrap);
  const H = (k) => $(`[data-h="${k}"]`, wrap);
  const grow = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  const applyVat = () => {
    const withVat = H('vatmode').value === 'vat';
    $$('[data-k="cost"]', wrap).forEach((c) => {
      if (c.dataset.touched) return;
      const net = num(c.dataset.net), v = num(c.dataset.vat);
      c.value = net ? String(r2(withVat ? net * (1 + v) : net)).replace('.', ',') : '';
    });
    summary();
  };
  const readLines = () => $$('.inv-line', wrap).map((el) => ({
    on: $('[data-k="on"]', el).checked, name: $('[data-k="name"]', el).value.trim(), qty: numIn($('[data-k="qty"]', el).value),
    unit: $('[data-k="unit"]', el).value.trim() || 'copë', cost: numIn($('[data-k="cost"]', el).value), part: $('[data-k="part"]', el).value, code: $('[data-k="code"]', el).value,
  }));
  const summary = () => {
    const ls = readLines().filter((l) => l.on && l.name);
    const s = r2(sum(ls, (l) => l.qty * l.cost));
    const t = numIn(H('total').value);
    const diff = t && Math.abs(s - t) > Math.max(1, t * 0.01);
    $('.inv-sum', wrap).innerHTML = `${pl(ls.length, 'artikull', 'artikuj')} · ${fmtQty(sum(ls, 'qty'))} njësi · vlera ${money(s)}${diff ? ` <span style="color:var(--warn)">(fatura: ${money(t)})</span>` : ''}`;
  };
  wrap.addEventListener('input', (e) => {
    if (e.target.matches('[data-k="cost"]')) e.target.dataset.touched = '1';
    if (e.target.matches('textarea')) grow(e.target);
    summary();
  });
  wrap.addEventListener('change', (e) => { if (e.target.matches('[data-h="vatmode"]')) applyVat(); else summary(); });
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    if (e.target.closest('[data-addline]')) {
      linesEl.insertAdjacentHTML('beforeend', lineHtml({ name: '', qty: 1, unit: 'copë', price: 0, vat: 0 }, linesEl.children.length));
      $('.inv-line:last-child textarea', linesEl).focus();
      return;
    }
    if (e.target.closest('[data-save]')) saveInvoice();
  });
  const saveInvoice = async () => {
    const ls = readLines().filter((l) => l.on && l.name && l.qty > 0);
    if (!ls.length) { toast('Zgjidh të paktën një material'); return; }
    const supplier = H('supplier').value.trim(), number = H('number').value.trim(), date = H('date').value || todayISO();
    const ref = `Faturë ${number || ''}${supplier ? ' – ' + supplier : ''}`.trim();
    let nNew = 0, nOld = 0;
    for (const l of ls) {
      let p = l.part ? getPart(Number(l.part)) : null;
      if (!p) {
        p = await save('parts', { name: l.name, code: l.code, unit: l.unit, qty: 0, cost: l.cost, price: 0, min: 0, supplier, warrantyMonths: 12 });
        nNew++;
      } else nOld++;
      if (l.cost) p.cost = l.cost;
      if (supplier) p.supplier = supplier;
      if (l.code && !p.code) p.code = l.code;
      await stockMove(p, l.qty, ref, number);
    }
    const total = numIn(H('total').value) || r2(sum(ls, (l) => l.qty * l.cost));
    if (H('expense').value === '1' && total > 0) {
      await save('payments', { type: 'expense', category: 'parts', amount: total, description: ref, supplier, invoiceNo: number, date, method: 'bank', status: 'paid', paid: [],
        lines: ls.map((l) => ({ name: l.name, qty: l.qty, unit: l.unit, cost: l.cost })) });
    }
    closeSheet(() => { render(); toast(`U shtuan ${pl(ls.length, 'material', 'materiale')} në magazinë${nNew ? ` (${nNew} të reja)` : ''}`); });
  };
  openSheetEl(wrap);
  $$('textarea', wrap).forEach(grow);
  applyVat();
}
/* PDF e ndarë nga WhatsApp / email → "Share → Atlas" */
async function takeSharedPdf() {
  const SH = window.Capacitor?.Plugins?.AtlasShare;
  if (!NATIVE || !SH) return;
  try {
    const r = await SH.take();
    if (!r || !r.path) return;
    const f = await window.Capacitor.Plugins.Filesystem.readFile({ path: r.path, directory: 'CACHE' });
    const bin = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
    importInvoiceBuffer(bin.buffer, r.name);
  } catch (e) { console.warn('share', e); toast('PDF e ndarë nuk u lexua'); }
}

/* ═══════════════ Inventari PDF ═══════════════ */
function buildInventoryPdf() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const s = S.settings;
  const L = 14, R = 196, PAGE_H = 297, BOTTOM = 280;
  const font = (st, sz) => { doc.setFont('helvetica', st); doc.setFontSize(sz); };
  const col = (c) => doc.setTextColor(c[0], c[1], c[2]);
  const ACC = [0, 103, 192], TX = [27, 27, 27], GR = [100, 100, 100], RED = [196, 43, 28];
  let y = 18;
  font('bold', 14); col(TX); if (s.companyName) doc.text(s.companyName, L, y);
  font('bold', 16); col(ACC); doc.text('INVENTARI I MAGAZINËS', R, y, { align: 'right' });
  font('normal', 9); col(GR); doc.text('Data: ' + fmtDateNum(todayISO()), R, y + 6, { align: 'right' });
  y += 14;
  const C = { nr: L + 1, name: L + 9, code: 104, qty: 146, unit: 148, cost: 174, val: R - 1 };
  const head = () => {
    doc.setFillColor(243, 246, 250); doc.rect(L, y - 4.5, R - L, 7, 'F');
    font('bold', 8); col(GR);
    doc.text('Nr', C.nr, y); doc.text('Artikulli', C.name, y); doc.text('Kodi', C.code, y);
    doc.text('Sasia', C.qty, y, { align: 'right' }); doc.text('Njës.', C.unit, y); doc.text('Kosto', C.cost, y, { align: 'right' }); doc.text('Vlera', C.val, y, { align: 'right' });
    y += 6.5;
  };
  head();
  const rows = [...S.parts].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  let total = 0;
  rows.forEach((p, i) => {
    font('normal', 8.5);
    const nl = doc.splitTextToSize(p.name || '', C.code - C.name - 3);
    const h = nl.length * 3.8 + 1.8;
    if (y + h > BOTTOM) { doc.addPage(); y = 18; head(); }
    const v = Math.max(0, num(p.qty)) * num(p.cost); total += v;
    col(GR); doc.text(String(i + 1), C.nr, y);
    col(TX); doc.text(nl, C.name, y);
    col(GR); doc.text(doc.splitTextToSize(p.code || '', 38)[0] || '', C.code, y);
    font('bold', 8.5); col(partLow(p) ? RED : TX); doc.text(fmtQty(p.qty), C.qty, y, { align: 'right' });
    font('normal', 8.5); col(GR); doc.text(p.unit || 'copë', C.unit, y);
    col(TX); doc.text(num(p.cost) ? fmtNum(p.cost) : '-', C.cost, y, { align: 'right' }); doc.text(v ? fmtNum(v) : '-', C.val, y, { align: 'right' });
    y += h;
    doc.setDrawColor(230, 230, 230); doc.setLineWidth(0.15); doc.line(L, y - 3, R, y - 3);
  });
  if (y + 16 > BOTTOM) { doc.addPage(); y = 18; }
  y += 4;
  font('bold', 11); col(ACC);
  doc.text(`${rows.length} artikuj · Vlera e stokut: ${fmtNum(total)} ${s.currency}`, R, y, { align: 'right' });
  const low = rows.filter(partLow).length;
  if (low) { y += 6; font('normal', 9); col(RED); doc.text(`${low} artikuj me stok të ulët ose të mbaruar (me të kuqe)`, R, y, { align: 'right' }); }
  const pages = doc.getNumberOfPages();
  for (let pg = 1; pg <= pages; pg++) { doc.setPage(pg); font('normal', 7.5); col([150, 150, 150]); doc.text(`Inventari ${fmtDateNum(todayISO())} · Faqe ${pg}/${pages}`, R, PAGE_H - 8, { align: 'right' }); }
  return doc.output('blob');
}
function stockExportSheet() {
  if (!S.parts.length) { toast('Magazina është bosh'); return; }
  actionSheet(`<b>Eksporto inventarin</b><div class="muted" style="margin-top:4px">${pl(S.parts.length, 'artikull', 'artikuj')}</div>`, '', [
    { icon: 'doc', label: 'PDF për printim / dërgim', run: () => sharePdf(buildInventoryPdf(), `Inventari_${todayISO()}.pdf`, 'Inventari') },
    { icon: 'download', label: 'Excel (CSV) — mund të ndryshohet dhe importohet përsëri', run: () => stockExport() },
  ]);
}

/* ═══════════════ Cilësimet: forma ═══════════════ */
function companyForm() {
  const s = S.settings;
  openForm({
    title: 'Profili dhe firma',
    values: s,
    fields: [
      { name: 'userName', label: 'Emri yt (për përshëndetjen)', placeholder: 'p.sh. Erik', group: 'Profili' },
      { name: 'companyName', label: 'Emri i firmës', group: 'Firma (del te oferta PDF)' },
      { name: 'companyAddress', label: 'Adresa' },
      { name: 'companyPhone', label: 'Telefoni', type: 'tel', row: true },
      { name: 'companyEmail', label: 'Email', type: 'email' },
      { name: 'companyNipt', label: 'NIPT' },
      { name: 'bankInfo', label: 'Të dhënat bankare (dalin te proforma)', type: 'textarea', rows: 3, placeholder: 'Banka: …\nIBAN: AL…\nMbajtësi: …' },
    ],
    onSave: async (v) => { Object.assign(S.settings, v); await saveSettings(); toast('U ruajt'); return render; },
  });
}

function locSettingsForm() {
  openForm({
    title: 'Lokacioni dhe navigimi',
    values: { baseGeo: fmtGeo(S.settings.baseGeo), navApp: S.settings.navApp || 'google' },
    fields: [
      { name: 'baseGeo', label: 'Baza ime (nga nisem për punë)', type: 'geo', hint: 'Shtyp "Ku jam" kur je në bazë. Nga këtu llogariten km vajtje-ardhje.' },
      { name: 'navApp', label: 'Navigo me', type: 'select', options: [['google', 'Google Maps'], ['waze', 'Waze']] },
    ],
    onSave: async (v) => {
      const g = await parseGeo(v.baseGeo);
      if (g === undefined || (g && !hasGeo(g))) { toast('Për bazën duhen koordinata. Shtyp "Ku jam".'); return false; }
      S.settings.baseGeo = g ? { lat: g.lat, lng: g.lng } : null;
      S.settings.navApp = v.navApp;
      await saveSettings();
      toast('U ruajt');
      return render;
    },
  });
}

/* ═══════════════ Njoftimet ditore ═══════════════ */
function notifForm() {
  openForm({
    title: 'Njoftimet',
    values: { ...S.settings, notifEnabled: S.settings.notifEnabled ? '1' : '0', dayCheck: S.settings.dayCheck === false ? '0' : '1' },
    fields: [
      { name: 'notifEnabled', label: 'Përmbledhja ditore', type: 'select', options: [['1', 'Aktive'], ['0', 'Joaktive']] },
      { name: 'notifHour', label: 'Ora e njoftimit', type: 'time', hint: 'Njoftimi vjen çdo ditë në këtë orë, vetëm nëse ka diçka për të parë.' },
      { name: 'dayCheck', label: 'Kontrolli i ditës (në darkë)', type: 'select', options: [['1', 'Aktiv'], ['0', 'Joaktiv']], group: 'Mbyllja e ditës' },
      { name: 'dayCheckHour', label: 'Ora e kontrollit', type: 'time', hint: 'Të kujton të mbyllësh punët, të shënosh orët, shpenzimet dhe arkëtimet e ditës.' },
    ],
    onSave: async (v) => {
      S.settings.notifEnabled = v.notifEnabled === '1';
      S.settings.notifHour = /^\d{2}:\d{2}$/.test(v.notifHour) ? v.notifHour : '08:00';
      S.settings.dayCheck = v.dayCheck === '1';
      S.settings.dayCheckHour = /^\d{2}:\d{2}$/.test(v.dayCheckHour) ? v.dayCheckHour : '19:00';
      await saveSettings();
      if (S.settings.notifEnabled && NATIVE) await ensureNotifPermission(true);
      await scheduleDigest();
      toast('U ruajt');
      return render;
    },
  });
}

/* Llogarit përmbajtjen e njoftimit për një ditë të caktuar (YYYY-MM-DD) */
function digestFor(day) {
  const active = S.jobs.filter(isActiveJob);
  const today = active.filter((j) => j.date === day);
  const late = active.filter((j) => j.date && j.date < day);
  const unpaid = S.payments.filter((p) => dueOf(p) > 0 && p.dueDate);
  const dueToday = unpaid.filter((p) => p.dueDate === day);
  const overdue = unpaid.filter((p) => p.dueDate < day);
  const lines = [];
  if (today.length) lines.push(`Sot: ${pl(today.length, 'punë', 'punë')} – ${today.slice(0, 3).map((j) => j.title).join(', ')}${today.length > 3 ? '…' : ''}`);
  if (late.length) lines.push(`Pa mbyllur: ${pl(late.length, 'punë', 'punë')} me datë të kaluar`);
  if (dueToday.length) lines.push(`Skadon sot: ${pl(dueToday.length, 'pagesë', 'pagesa')} · ${money(sum(dueToday, dueOf))}`);
  if (overdue.length) lines.push(`Me vonesë: ${pl(overdue.length, 'pagesë', 'pagesa')} · ${money(sum(overdue, dueOf))}`);
  const svc = allServices();
  const svc3 = svc.filter((x) => x.m.svcNext === addDays(day, 3));
  const svcDay = svc.filter((x) => x.m.svcNext === day);
  const svcLate = svc.filter((x) => x.m.svcNext < day);
  const nm = (arr) => arr.slice(0, 3).map((x) => `${x.m.name} (${x.c.name})`).join(', ') + (arr.length > 3 ? '…' : '');
  if (svc3.length) lines.unshift(`Servis pas 3 ditësh: ${nm(svc3)}`);
  if (svcDay.length) lines.unshift(`Servis sot: ${nm(svcDay)}`);
  if (svcLate.length) lines.push(`Servise të vonuara: ${svcLate.length}`);
  const wAll = allWarranties();
  const w7 = wAll.filter((x) => x.until === addDays(day, 7));
  const w0 = wAll.filter((x) => x.until === day);
  const wn = (a) => a.slice(0, 3).map((x) => `${x.u.name} (${cName(x.j.customerId) || '—'})`).join(', ') + (a.length > 3 ? '…' : '');
  if (w7.length) lines.push(`Garancia skadon pas 7 ditësh: ${wn(w7)}`);
  if (w0.length) lines.push(`Garancia skadon sot: ${wn(w0)}`);
  const lowSt = S.parts.filter(partLow);
  if (lowSt.length) lines.push(`Pak në stok: ${pl(lowSt.length, 'artikull', 'artikuj')} (${lowSt.slice(0, 3).map((x) => x.name).join(', ')}${lowSt.length > 3 ? '…' : ''})`);
  const lowCr = S.customers.filter(creditLow);
  if (lowCr.length) lines.push(`Kredi e ulët: ${lowCr.slice(0, 3).map((c) => `${c.name} (${money(creditBalance(c))})`).join(', ')}`);
  if (!lines.length) return null;
  const title = svc3.length || svcDay.length ? 'Atlas · Servis periodik' : dueToday.length || overdue.length ? 'Atlas · Afate pagesash dhe punë' : 'Atlas · Punët e tua';
  return { title, body: lines.join('\n') };
}

async function ensureNotifPermission(ask) {
  const LN = window.Capacitor?.Plugins?.LocalNotifications;
  if (!LN) return false;
  let st = await LN.checkPermissions();
  if (st.display !== 'granted' && ask) st = await LN.requestPermissions();
  return st.display === 'granted';
}

let digestTimer = null;
function queueDigest() {
  if (!NATIVE) return;
  clearTimeout(digestTimer);
  digestTimer = setTimeout(() => {
    scheduleDigest().catch((e) => console.warn('njoftime', e));
    updateWidget().catch((e) => console.warn('widget', e));
  }, 800);
}
/* Fshin njoftimet e vjetra dhe planifikon 14 ditët e ardhshme me të dhënat aktuale.
   Thirret sa herë ndryshon diçka, ndaj njoftimi është gjithmonë i përditësuar. */
async function scheduleDigest() {
  const LN = window.Capacitor?.Plugins?.LocalNotifications;
  if (!NATIVE || !LN) return;
  const pending = await LN.getPending();
  const mine = (pending.notifications || []).filter((n) => n.id >= 7000 && n.id < 7200);
  if (mine.length) await LN.cancel({ notifications: mine.map((n) => ({ id: n.id })) });
  if (!S.settings.notifEnabled && !S.settings.dayCheck) return;
  if (!(await ensureNotifPermission(false))) return;
  const [hh, mm] = (S.settings.notifHour || '08:00').split(':').map(Number);
  const now = new Date();
  const list = [];
  for (let i = 0; i < 14; i++) {
    if (S.settings.dayCheck) {
      const [eh, em] = (S.settings.dayCheckHour || '19:00').split(':').map(Number);
      const ev = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, eh, em, 0);
      const dc = dayCheckFor(isoDate(ev));
      if (ev > now && !(i === 0 && S.settings.dayClosed === todayISO())) list.push({ id: 7100 + i, title: dc.title, body: dc.body, largeBody: dc.body, schedule: { at: ev, allowWhileIdle: true }, smallIcon: 'ic_stat_atlas', iconColor: '#0067C0', extra: { hash: '#/daycheck' } });
    }
    if (!S.settings.notifEnabled) continue;
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hh, mm, 0);
    if (at <= now) continue;
    const d = digestFor(isoDate(at));
    if (!d) continue;
    list.push({ id: 7000 + i, title: d.title, body: d.body, largeBody: d.body, schedule: { at, allowWhileIdle: true }, smallIcon: 'ic_stat_atlas', iconColor: '#0067C0', extra: { hash: '#/home' } });
  }
  if (list.length) await LN.schedule({ notifications: list });
}
async function notifTest() {
  const LN = window.Capacitor?.Plugins?.LocalNotifications;
  if (!LN) return;
  if (!(await ensureNotifPermission(true))) { toast('Lejo njoftimet për Atlas te Cilësimet e telefonit'); return; }
  const d = digestFor(todayISO()) || { title: 'Atlas', body: 'Asgjë urgjente sot. Njoftimi funksionon ✓' };
  await LN.schedule({ notifications: [{ id: 7999, title: d.title, body: d.body, largeBody: d.body, schedule: { at: new Date(Date.now() + 2000) }, smallIcon: 'ic_stat_atlas', iconColor: '#0067C0' }] });
  toast('Njoftimi vjen pas 2 sekondash');
}

function quoteSettingsForm() {
  const s = S.settings;
  openForm({
    title: 'Oferta dhe monedha',
    values: s,
    fields: [
      { name: 'currency', label: 'Monedha', type: 'select', options: [['€', 'Euro (€)'], ['L', 'Lek (L)'], ['$', 'Dollar ($)'], ['CHF', 'Frang zviceran (CHF)']], row: true },
      { name: 'vat', label: 'TVSH (%)', type: 'number' },
      { name: 'quotePrefix', label: 'Prefiksi i ofertës', placeholder: 'OF', row: true, hint: 'p.sh. OF-2026-001' },
      { name: 'quoteNext', label: 'Numri tjetër', type: 'number' },
      { name: 'quoteValidDays', label: 'Vlefshmëria e ofertës (ditë)', type: 'number' },
      { name: 'quoteTerms', label: 'Kushtet standarde', type: 'textarea', rows: 4 },
      { name: 'hourRate', label: `Ora e punës (${S.settings.currency}/orë)`, type: 'number', row: true, group: 'Tarifat e punës' },
      { name: 'kmRate', label: `Kilometri (${S.settings.currency}/km)`, type: 'number', hint: 'Përdoren te punët e reja për llogaritjen e çmimit' },
    ],
    onSave: async (v) => {
      v.quoteNext = Math.max(1, Math.round(num(v.quoteNext) || 1));
      v.quotePrefix = (v.quotePrefix || 'OF').replace(/\s+/g, '');
      Object.assign(S.settings, v);
      await saveSettings();
      toast('U ruajt');
      return render;
    },
  });
}

/* ═══════════════ Backup / Restore ═══════════════ */
function backupData() {
  return {
    app: 'atlas', format: 1, version: APP_VERSION, exportedAt: new Date().toISOString(),
    settings: [S.settings], customers: S.customers, jobs: S.jobs, payments: S.payments, quotes: S.quotes, parts: S.parts,
  };
}
function backupName() {
  const d = new Date();
  return `atlas-backup-${todayISO()}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.json`;
}
async function markBackup() { S.settings.lastBackup = Date.now(); await saveSettings(); render(); }

async function backupShare() {
  const blob = new Blob([JSON.stringify(backupData())], { type: 'application/json' });
  const name = backupName();
  if (NATIVE) {
    const done = await nativeShareFile(blob, name, 'Atlas backup');
    if (done) { await markBackup(); toast('Backup u ruajt'); }
    return;
  }
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Atlas backup' });
      await markBackup();
      toast('Backup u ruajt');
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  downloadBlob(blob, name);
  await markBackup();
  toast('Backup u shkarkua në Downloads');
}
async function backupDownload() {
  downloadBlob(new Blob([JSON.stringify(backupData())], { type: 'application/json' }), backupName());
  await markBackup();
  toast('Backup u shkarkua në Downloads');
}

function restorePick() {
  const input = document.createElement('input');
  input.type = 'file';
  if (!NATIVE) input.accept = '.json,application/json';
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    let data;
    try { data = JSON.parse(await f.text()); } catch { toast('Skedari nuk është backup i vlefshëm'); return; }
    if (!data || data.app !== 'atlas' || !Array.isArray(data.customers)) { toast('Ky skedar nuk është backup i Atlas'); return; }
    const when = data.exportedAt ? new Date(data.exportedAt) : null;
    const ok = await confirmDialog('Rikthe backup-in?',
      `Backup${when ? ' i ' + fmtDate(isoDate(when), true) : ''}: ${pl(data.customers.length, 'klient', 'klientë')}, ${pl((data.jobs || []).length, 'punë', 'punë')}, ${pl((data.payments || []).length, 'pagesë', 'pagesa')}, ${pl((data.quotes || []).length, 'ofertë', 'oferta')}.\n\nTë dhënat aktuale do zëvendësohen.`,
      'Rikthe', true);
    if (!ok) return;
    const settings = Object.assign({}, DEFAULT_SETTINGS, (data.settings && data.settings[0]) || {}, { key: 'app', lastBackup: Date.now() });
    await DB.replaceAll({ customers: data.customers, jobs: data.jobs || [], payments: data.payments || [], quotes: data.quotes || [], parts: data.parts || [], settings: [settings] });
    await loadAll();
    render();
    toast('Të dhënat u rikthyen');
  };
  input.click();
}

async function wipeAll() {
  const ok = await confirmDialog('Fshi gjithçka?', 'Të gjithë klientët, punët, pagesat dhe ofertat do fshihen nga ky telefon. Kjo nuk kthehet pa backup.', 'Vazhdo', true);
  if (!ok) return;
  const ok2 = await confirmDialog('Je i sigurt?', 'Ky është konfirmimi i fundit.', 'Fshi gjithçka', true);
  if (!ok2) return;
  await DB.replaceAll({ customers: [], jobs: [], payments: [], quotes: [], parts: [], settings: [Object.assign({}, DEFAULT_SETTINGS)] });
  await loadAll();
  location.replace('#/home');
  render();
  toast('Të dhënat u fshinë');
}

/* ═══════════════ Veprimet (klikimet) ═══════════════ */
const ACTIONS = {
  back: (el) => { if (navDepth > 1) history.back(); else location.replace(el.dataset.to); },
  tab: (el) => location.replace(el.dataset.to),
  go: (el) => { location.hash = el.dataset.to; },
  settings: () => { location.hash = '#/settings'; },
  'new-customer': () => customerForm(),
  'edit-customer': (el) => customerForm(getC(+el.dataset.id)),
  'delete-customer': (el) => deleteCustomer(+el.dataset.id),
  'new-job': (el) => jobForm(null, el.dataset.customer ? { customerId: el.dataset.customer } : {}),
  'edit-job': (el) => jobForm(getJ(+el.dataset.id)),
  'delete-job': (el) => deleteJob(+el.dataset.id),
  'job-status': (el) => setJobStatus(+el.dataset.id, el.dataset.status),
  'new-payment': (el) => paymentForm(null, el.dataset.type === 'expense' ? { type: 'expense', status: 'paid', category: 'parts' } : el.dataset.job ? { jobId: +el.dataset.job } : el.dataset.customer ? { customerId: el.dataset.customer } : {}),
  'geo-gps': (el) => fillMyPosition(el),
  'sub-new': (el) => subForm(+el.dataset.id, null),
  'sub-open': (el) => subSheet(+el.dataset.id, el.dataset.sub),
  'part-new': () => partForm(null),
  'part-open': (el) => partSheet(+el.dataset.id),
  'stock-import': () => stockImportForm(),
  'stock-export': () => stockExportSheet(),
  'invoice-import': () => pickInvoiceFile(),
  'job-part-add': (el) => jobPartAdd(+el.dataset.id),
  'job-part-open': (el) => jobPartOpen(+el.dataset.id, el.dataset.key),
  'loc-new': (el) => locationForm(+el.dataset.id, null),
  'loc-open': (el) => locationSheet(+el.dataset.id, el.dataset.loc),
  'edit-loc-settings': () => locSettingsForm(),
  'credit-topup': (el) => creditTopupForm(+el.dataset.id),
  'credit-use': (el) => creditUseForm(+el.dataset.id),
  'credit-notify': (el) => creditNotify(+el.dataset.id),
  'job-tomorrow': async (el) => { const j = getJ(+el.dataset.id); if (!j) return; j.date = addDays(todayISO(), 1); await save('jobs', j); render(); toast('U shty për nesër'); },
  'day-close': async () => { S.settings.dayClosed = todayISO(); await saveSettings(); render(); toast('Dita u mbyll. Natën e mirë!'); },
  'open-payment': (el) => openPayment(+el.dataset.id),
  'new-quote': (el) => quoteEditor(null, el.dataset.customer ? { customerId: el.dataset.customer } : {}),
  'edit-quote': (el) => quoteEditor(getQ(+el.dataset.id)),
  'delete-quote': (el) => deleteQuote(+el.dataset.id),
  'quote-status': (el) => setQuoteStatus(+el.dataset.id, el.dataset.status),
  'quote-to-job': (el) => quoteToJob(+el.dataset.id),
  'quote-duplicate': (el) => duplicateQuote(+el.dataset.id),
  'quote-share': (el) => shareQuote(+el.dataset.id),
  'quote-whatsapp': (el) => whatsappQuote(+el.dataset.id),
  'quote-payment': (el) => quotePaymentForm(+el.dataset.id),
  'statement': (el) => openStatement(+el.dataset.id),
  'wa-app': () => setWaApp(),
  'new-machine': (el) => machineForm(+el.dataset.id, null),
  'edit-machine': (el) => { const [c, m] = el.dataset.id.split(':'); machineForm(+c, findMachine(+c, m)); },
  'delete-machine': (el) => { const [c, m] = el.dataset.id.split(':'); return deleteMachine(+c, m); },
  'machine-job': (el) => { const [c, mid] = el.dataset.id.split(':'); const m = findMachine(+c, mid); jobForm(null, { customerId: +c, machine: m?.name || '', machineId: mid }); },
  'svc-job': (el) => serviceJob(el.dataset.id),
  'svc-done': (el) => serviceDoneNow(el.dataset.id),
  'new-service': () => (S.customers.length ? machineForm(null, null) : toast('Shto fillimisht një klient')),
  'new-expense': (el) => paymentForm(null, { type: 'expense', jobId: +el.dataset.job, category: 'parts' }),
  'proforma': (el) => openProforma(el.dataset.kind, +el.dataset.id),
  'agenda-week': (el) => location.replace(`#/agenda${+el.dataset.w ? '?w=' + el.dataset.w : ''}`),
  'export': () => exportForm(),
  'pin-set': () => setPin(),
  'pin-remove': () => removePin(),
  'pin-bio': () => toggleBio(),
  'auto-backup-now': async () => { const ok = await autoBackup(true); render(); toast(ok ? 'Backup u ruajt te Documents/Atlas' : 'Backup dështoi — shih gabimin'); },
  'auto-backup-toggle': async () => { S.settings.autoBackup = S.settings.autoBackup === false; await saveSettings(); render(); if (S.settings.autoBackup) autoBackup(true); },
  'wa-chat': (el) => { const c = getC(+el.dataset.id); if (c) sendWhatsAppText(waNumber(c.phone), ''); },
  'job-report': (el) => openReport(+el.dataset.id),
  'cat-new': () => catalogForm(null),
  'cat-open': (el) => catalogItemSheet(el.dataset.id),
  'cat-import': () => catalogImport(),
  'stats-year': (el) => location.replace(`#/stats?y=${el.dataset.y}`),
  'stats-month': (el) => location.replace(`#/stats?y=${el.dataset.y}&m=${el.dataset.m}`),
  'quote-download': (el) => downloadQuote(+el.dataset.id),
  'edit-company': () => companyForm(),
  'edit-quote-settings': () => quoteSettingsForm(),
  'edit-notif': () => notifForm(),
  'notif-test': () => notifTest(),
  'backup-share': () => backupShare(),
  'backup-download': () => backupDownload(),
  restore: () => restorePick(),
  wipe: () => wipeAll(),
  install: async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => {});
    installPrompt = null;
    render();
  },
};

function onClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el || (el.closest('.sheet-wrap, .dialog-wrap') && !el.hasAttribute('data-in-sheet'))) return;
  const fn = ACTIONS[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  Promise.resolve(fn(el)).catch((err) => { console.error(err); toast('Gabim: ' + err.message); });
}

function onInput(e) {
  if (e.target.matches('[data-search]') && currentList) {
    $('#list').innerHTML = currentList(e.target.value);
  }
}

/* ═══════════════ Nisja ═══════════════ */
async function requestPersist() {
  try {
    if (navigator.storage && navigator.storage.persisted) {
      persisted = await navigator.storage.persisted();
      if (!persisted && navigator.storage.persist) persisted = await navigator.storage.persist();
    } else persisted = false;
  } catch { persisted = false; }
  if (parseHash().parts[0] === 'settings') render();
}

async function setupNotifications() {
  const LN = window.Capacitor?.Plugins?.LocalNotifications;
  if (!LN) return;
  LN.addListener('localNotificationActionPerformed', (a) => {
    const to = a?.notification?.extra?.hash || '#/home';
    if (location.hash !== to) location.hash = to;
  });
  try {
    if (S.settings.notifEnabled) await ensureNotifPermission(true);
    await scheduleDigest();
  } catch (e) { console.warn('njoftime', e); }
}
async function boot() {
  try {
    await DB.open();
    await loadAll();
  } catch (e) {
    console.error(e);
    $('#app').innerHTML = `<div class="empty" style="padding-top:80px">${icon('alert')}<h3>Databaza nuk u hap</h3>
      <p>${esc(e.message || e)}</p><button class="btn primary" onclick="location.reload()">Provo përsëri</button></div>`;
    return;
  }
  window.addEventListener('hashchange', () => { navDepth++; render(); });
  window.addEventListener('popstate', onPopState);
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  const showFocused = () => {
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) a.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  window.addEventListener('resize', () => setTimeout(showFocused, 60));
  document.addEventListener('focusin', () => setTimeout(showFocused, 350));
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (parseHash().parts[0] === 'settings') render(); });
  if (!location.hash || location.hash === '#') history.replaceState(null, '', '#/home');
  navDepth = 1;
  if (!S.settings.autoBillDone) {
    for (const j of S.jobs.filter((x) => x.status === 'done')) await autoBillJob(j);
    S.settings.autoBillDone = true;
    await saveSettings();
  }
  if (!S.settings.payRepair1) {
    const fixed = await repairDuplicatePayments();
    S.settings.payRepair1 = true;
    await saveSettings();
    if (fixed) setTimeout(() => toast(`U rregulluan ${pl(fixed, 'pagesë e dyfishtë', 'pagesa të dyfishta')}`), 900);
  }
  if (!S.settings.machinesMigrated) {
    for (const j of S.jobs.filter((x) => x.customerId && String(x.machine || '').trim() && !x.machineId)) {
      j.machineId = await ensureMachine(j.customerId, j.machine);
      await save('jobs', j);
    }
    S.settings.machinesMigrated = true;
    await saveSettings();
  }
  await runSubscriptions();
  document.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-filetext]') || !e.target.files[0]) return;
    const txt = await e.target.files[0].text();
    const ta = e.target.form?.elements.list;
    if (ta) { ta.value = (ta.value ? ta.value.trimEnd() + '\n' : '') + txt.replace(/^\ufeff/, ''); toast(`U lexuan ${txt.split(/\r?\n/).filter(Boolean).length} rreshta`); }
  });
  render();
  if (S.settings.pinHash) lockApp();
  window.addEventListener('atlasShared', () => takeSharedPdf());
  if (NATIVE) setTimeout(takeSharedPdf, 600);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (S.settings.pinHash && hiddenAt && Date.now() - hiddenAt > 60000) lockApp();
    autoBackup(false);
    runSubscriptions().then((n) => { if (n) render(); });
    queueDigest();
  });
  requestPersist();
  if (NATIVE) { setupNotifications(); setTimeout(() => autoBackup(false), 4000); }
  if (!NATIVE && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot();
