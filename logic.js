// Pure functions, shared by app.js and test.mjs.
export const MIN_EXP = -2, MAX_EXP = 10; // row step = 10^exp

// 10 rows: step×1..10, or, when a row is opened, that row followed by its 9 subdivisions.
export function rows(exp, open = null) {
  const step = 10 ** exp;
  return Array.from({ length: 10 }, (_, i) =>
    +(open === null ? (i + 1) * step : open + i * step / 10).toPrecision(12));
}

// Rates are all quoted against one base, so any pair is a cross rate.
export const crossRate = (rates, from, to) =>
  rates?.[from] > 0 && rates?.[to] > 0 ? rates[to] / rates[from] : null;

export function parseRate(text) {
  const n = Number(String(text).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// "12,5+3×2" → 18.5. × and ÷ bind first; a trailing operator is ignored while typing.
export function calc(text) {
  const s = String(text).replace(/\s/g, '').replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/')
    .replace(/−/g, '-').replace(/[-+*/.]+$/, '');
  if (!/^(\d+(\.\d*)?|\.\d+)([-+*/](\d+(\.\d*)?|\.\d+))*$/.test(s)) return null;
  const total = s.split(/(?=[-+])/).reduce((sum, term) => {
    const [first, ...rest] = term.replace(/^[-+]/, '').split(/(?=[*/])/);
    const value = rest.reduce((v, f) => f[0] === '*' ? v * f.slice(1) : v / f.slice(1), Number(first));
    return term[0] === '-' ? sum - value : sum + value;
  }, 0);
  const n = +total.toPrecision(12);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

// Keep only well-formed entries of the API answer; null if unusable.
export function cleanRates(data) {
  if (data?.result !== 'success') return null;
  const rates = Object.fromEntries(Object.entries(data.rates ?? {})
    .filter(([c, v]) => /^[A-Z]{3}$/.test(c) && Number.isFinite(v) && v > 0));
  return Object.keys(rates).length > 1 ? rates : null;
}

const fr = max => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: max });
// Thousands separator in what is being typed; digits after a comma stay as they are.
export const group = text => String(text).replace(/\s/g, '').replace(/(^|[^\d,.])(\d+)/g,
  (_, before, digits) => before + digits.replace(/\B(?=(\d{3})+$)/g, '\u202f'));
// No K/M suffix: the value sits in an input and must stay readable by calc().
export const formatField = n => new Intl.NumberFormat('fr-FR',
  { maximumFractionDigits: n >= 1 || n === 0 ? 2 : 6 }).format(n);
export function formatSource(n) {
  if (n >= 1e9) return fr(3).format(n / 1e9) + 'Md';
  if (n >= 1e6) return fr(4).format(n / 1e6) + 'M';
  if (n >= 1e3) return fr(3).format(n / 1e3) + 'K';
  return fr(4).format(n);
}
export function formatTarget(n) {
  if (n >= 1e9) return fr(2).format(n / 1e9) + 'Md';
  if (n >= 1e6) return fr(2).format(n / 1e6) + 'M';
  const d = n >= 1e4 ? 0 : n >= 1 || n === 0 ? 2 : Math.min(8, 2 - Math.floor(Math.log10(n)));
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}
