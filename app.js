import { MIN_EXP, MAX_EXP, rows, crossRate, parseRate, calc, group, cleanRates, formatSource, formatTarget, formatField } from './logic.js';

const API = 'https://open.er-api.com/v6/latest/EUR';
const $ = id => document.getElementById(id);

const load = () => {
  try { return JSON.parse(localStorage.getItem('devises')) ?? {}; } catch { return {}; }
};
const state = { from: 'USD', to: 'EUR', exp: 1, custom: {}, fav: [], rates: null, updated: 0, next: 0, ...load() };
let open = null; // amount of the opened row
const save = () => {
  try { localStorage.setItem('devises', JSON.stringify(state)); } catch { /* private mode */ }
};

const pair = () => `${state.from}/${state.to}`;
const rate = () => state.custom[pair()] ?? crossRate(state.rates, state.from, state.to);

function render() {
  const r = rate();
  $('from').textContent = state.from;
  $('to').textContent = state.to + (state.custom[pair()] ? ' *' : '');
  $('rows').replaceChildren(...rows(state.exp, open).map((amount, i) => {
    const row = document.createElement('button');
    row.className = 'row' + (open !== null && i ? ' sub' : '');
    const a = document.createElement('span'), b = document.createElement('span');
    a.textContent = formatSource(amount);
    b.textContent = r ? formatTarget(amount * r) : '—';
    row.append(a, b);
    row.onclick = () => {
      if (swiped) return;
      open = open === null && state.exp > MIN_EXP ? amount : null;
      render();
    };
    return row;
  }));
  $('status').hidden = !!r;
  $('rate').textContent = r
    ? `1 ${state.from} → ${new Intl.NumberFormat('fr-FR', { maximumSignificantDigits: 5 }).format(r)} ${state.to}`
    : 'Aucun taux disponible';
  $('date').textContent = state.custom[pair()] ? 'Taux personnalisé'
    : state.updated ? 'Mise à jour : ' + new Date(state.updated).toLocaleString('fr-FR',
      { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : 'Connectez-vous une fois à Internet';
  $('reset').hidden = !state.custom[pair()];
  convert();
}

// Regroup the digits, keeping the caret after the same character.
function regroup(input) {
  let left = input.value.slice(0, input.selectionStart).replace(/\s/g, '').length;
  const value = group(input.value);
  let at = 0;
  while (left && at < value.length) if (!/\s/.test(value[at++])) left--;
  input.value = input.dataset.last = value;
  input.setSelectionRange(at, at);
}

// Either field can be typed in; the other one shows the conversion.
let typed = $('amount');
function convert() {
  const reverse = typed === $('converted');
  const other = reverse ? $('amount') : $('converted');
  const n = calc(typed.value), r = rate();
  other.value = n !== null && r ? formatField(reverse ? n / r : n * r) : '';
  $('total').textContent = n !== null && /[-+−×÷*/]/.test(typed.value)
    ? `= ${formatField(n)} ${reverse ? state.to : state.from}` : '';
  $('total').style.gridColumn = reverse ? 2 : 1;
  for (const [input, code] of [[$('amount'), state.from], [$('converted'), state.to]]) {
    input.placeholder = code;
    input.setAttribute('aria-label', `Montant en ${code}`);
  }
}
for (const input of [$('amount'), $('converted')]) {
  input.onfocus = () => {
    if (typed === input) return;
    typed.value = input.value = '';
    typed = input;
    convert();
  };
  input.oninput = e => {
    // Backspace over a separator would only see it come back: delete the digit before it too.
    const bare = s => s.replace(/\s/g, '');
    const at = input.selectionStart;
    if (e.inputType === 'deleteContentBackward' && bare(input.value) === bare(input.dataset.last ?? '')) {
      input.setRangeText('', Math.max(0, at - 1), at, 'end');
    }
    regroup(input);
    convert();
  };
  input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
}
// The iOS decimal keypad has no operators. Cancelling mousedown keeps the keyboard open.
for (const b of $('ops').children) {
  b.onmousedown = e => e.preventDefault();
  b.onclick = () => {
    typed.setRangeText(b.textContent, typed.selectionStart, typed.selectionEnd, 'end');
    regroup(typed);
    typed.focus();
    convert();
  };
}
// iOS lays the keyboard over the page: fit the app into what stays visible.

async function refresh() {
  if (state.rates && Date.now() < state.next) return;
  try {
    const data = await (await fetch(API, { cache: 'no-store' })).json();
    const rates = cleanRates(data);
    if (!rates) return;
    state.rates = rates;
    state.updated = data.time_last_update_unix * 1000;
    state.next = data.time_next_update_unix * 1000;
    save();
    render();
  } catch { /* offline: keep the stored rates */ }
}

// Horizontal swipe changes the order of magnitude.
let start = null, swiped = false;
$('rows').addEventListener('pointerdown', e => { start = [e.clientX, e.clientY]; swiped = false; });
$('rows').addEventListener('pointerup', e => {
  if (!start) return;
  const dx = e.clientX - start[0], dy = e.clientY - start[1];
  start = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
  swiped = true;
  scale(dx < 0 ? 1 : -1);
});
function scale(d) {
  state.exp = Math.min(MAX_EXP, Math.max(MIN_EXP, state.exp + d));
  open = null;
  save();
  render();
}
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.target.closest('#exact')) return;
  if (e.key === 'ArrowRight') scale(1);
  if (e.key === 'ArrowLeft') scale(-1);
});

const sheet = $('sheet'), picker = $('picker'), editor = $('editor');
for (const d of [sheet, picker, editor]) d.onclick = e => { if (e.target === d) d.close(); };
$('header').onclick = () => sheet.showModal();
$('cancel').onclick = () => sheet.close();
$('swap').onclick = () => {
  [state.from, state.to] = [state.to, state.from];
  open = null; save(); render(); sheet.close();
};

$('custom').onclick = () => {
  sheet.close();
  $('editorLabel').textContent = `1 ${state.from} = ? ${state.to}`;
  $('value').value = rate() ? String(+rate().toPrecision(6)).replace('.', ',') : '';
  $('value').setCustomValidity('');
  editor.showModal();
};
$('value').oninput = () => $('value').setCustomValidity('');
$('editorForm').onsubmit = e => {
  const n = parseRate($('value').value);
  if (!n) {
    e.preventDefault();
    $('value').setCustomValidity('Entrez un nombre positif');
    $('value').reportValidity();
    return;
  }
  state.custom[pair()] = n; save(); render();
};
$('editorCancel').onclick = () => editor.close();
$('reset').onclick = () => { delete state.custom[pair()]; save(); render(); sheet.close(); };

let side = 'from';
const names = new Intl.DisplayNames(['fr'], { type: 'currency' });
const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function list() {
  const q = plain($('search').value.trim());
  const codes = Object.keys(state.rates ?? { EUR: 1, USD: 1 }).sort();
  const starred = c => state.fav.includes(c);
  $('codes').replaceChildren(...codes
    .filter(c => plain(`${c} ${names.of(c)}`).includes(q))
    .sort((a, b) => starred(b) - starred(a)) // favourites first, each group stays alphabetical
    .map(c => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', c === state[side]);
      const code = document.createElement('strong');
      code.textContent = c;
      b.append(code, ` ${names.of(c)}`);
      b.onclick = () => {
        const other = side === 'from' ? 'to' : 'from';
        if (c === state[other]) state[other] = state[side];
        state[side] = c;
        open = null; save(); render(); picker.close();
      };
      const star = document.createElement('button');
      star.type = 'button';
      star.className = 'star';
      star.textContent = starred(c) ? '★' : '☆';
      star.setAttribute('aria-pressed', starred(c));
      star.setAttribute('aria-label', `${c} en favori`);
      star.onclick = () => {
        state.fav = starred(c) ? state.fav.filter(f => f !== c) : [...state.fav, c];
        save(); list();
      };
      const line = document.createElement('div');
      line.append(b, star);
      return line;
    }));
}
function pick(s) {
  side = s;
  $('pickFrom').setAttribute('aria-pressed', s === 'from');
  $('pickTo').setAttribute('aria-pressed', s === 'to');
  $('pickFrom').textContent = `De : ${state.from}`;
  $('pickTo').textContent = `Vers : ${state.to}`;
  list();
}
$('choose').onclick = () => { sheet.close(); $('search').value = ''; pick('from'); picker.showModal(); };
$('pickFrom').onclick = () => pick('from');
$('pickTo').onclick = () => pick('to');
$('search').oninput = list;
$('close').onclick = () => picker.close();

render();
refresh();
addEventListener('online', refresh);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
navigator.serviceWorker?.register('sw.js');
navigator.storage?.persist?.();
