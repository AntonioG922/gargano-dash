// 💲 Price book: Trader Joe's vs Whole Foods. Uses globals from index.html: db, el, toast, state, $, render.
// The math lives in pricing.js (window.Pricing) so it can be tested on its own.
const Prices = (() => {
  const P = window.Pricing;
  const { STORES, money, unitLabel } = P;
  const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1xSD-N4zVGdXoGbc_408h1wqsKkTRZm8-G9kvxiVrZVw/edit';
  const STALE_DAYS = 30;
  const DAY = 86400000;

  let items = new Map();     // id -> price_items row
  let prices = new Map();    // item id -> { tj, wf } store_prices rows
  let index = [];            // for matching grocery names
  let cache = new Map();     // grocery name|amount -> comparison
  let loaded = false, started = false;
  const ui = { query: '', filter: 'all', tripOpen: false };

  // ---------- data ----------
  async function refresh() {
    const [a, b] = await Promise.all([
      db.from('price_items').select('*'),
      db.from('store_prices').select('*'),
    ]);
    if (a.error || b.error) { console.error(a.error || b.error); return; }
    items = new Map(a.data.map(r => [r.id, r]));
    prices = new Map();
    for (const r of b.data) {
      if (!prices.has(r.item_id)) prices.set(r.item_id, {});
      prices.get(r.item_id)[r.store] = r;
    }
    reindex();
    loaded = true;
    renderPage();
    if (typeof render === 'function') render(); // the grocery list shows prices too
  }
  function reindex() { index = P.buildIndex([...items.values()]); cache = new Map(); }
  function start() { if (started) return; started = true; refresh(); }
  function stop() { started = false; loaded = false; items = new Map(); prices = new Map(); index = []; cache = new Map(); }

  const compareItem = (it, want) => P.compare(it, prices.get(it.id) || {}, want);
  function lastChecked() {
    let max = null;
    for (const s of prices.values()) for (const r of Object.values(s)) if (r.checked_at && (!max || r.checked_at > max)) max = r.checked_at;
    return max;
  }
  const daysSince = d => Math.floor((Date.now() - new Date(d + 'T12:00:00')) / DAY);
  const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const isStale = () => { const d = lastChecked(); return !!d && daysSince(d) > STALE_DAYS; };

  // ---------- for the grocery list ----------
  function lookup(g) {
    if (!loaded) return null;
    const key = `${g.name}|${g.quantity ?? ''}|${g.unit ?? ''}`;
    if (cache.has(key)) return cache.get(key);
    const it = P.matchItem(index, g.name);
    const c = it ? compareItem(it, P.wantFrom(g.quantity, g.unit)) : null;
    cache.set(key, c);
    return c;
  }

  const storeTag = (store, text, cls = '') =>
    el('span', { class: `st st-${store} ${cls}`.trim() }, el('b', {}, STORES[store].short), ' ', text);

  // Shelf price when both packages are the same size, otherwise price per lb / fl oz / each.
  function pair(c) {
    const sameSize = c.tj.qty === c.wf.qty && c.tj.dim === c.wf.dim && !c.estimated;
    const show = s => sameSize ? money(c[s].price) + (c[s].perLb ? '/lb' : '')
      : (c.estimated ? '≈' : '') + unitLabel(c.unit[s], c.unit.kind);
    return { tj: show('tj'), wf: show('wf') };
  }

  function priceLine(g) {
    const c = lookup(g);
    if (!c || c.status === 'none') return null;
    const line = el('span', { class: 'pl', title: `Price book: ${c.item.name}` });
    if (c.status === 'only') {
      line.append(storeTag(c.onlyAt, money(c[c.onlyAt].price), 'win'), el('i', {}, `only at ${STORES[c.onlyAt].short}`));
    } else if (c.status === 'differ') {
      line.append(storeTag('tj', money(c.tj.price)), storeTag('wf', money(c.wf.price)), el('i', {}, 'sizes differ'));
    } else {
      const p = pair(c);
      line.append(storeTag('tj', p.tj, c.winner === 'tj' ? 'win' : c.winner === 'wf' ? 'lose' : ''),
        storeTag('wf', p.wf, c.winner === 'wf' ? 'win' : c.winner === 'tj' ? 'lose' : ''));
      if (c.winner === 'same') line.append(el('i', {}, 'same price'));
      else if (c.savings >= 0.25) line.append(el('i', {}, `save ${money(c.savings)}`));
    }
    return line;
  }

  // The "where should we shop?" card at the top of the list.
  function tripCard(groceries) {
    if (!loaded || !items.size) return null;
    const rows = groceries.map(g => ({ g, name: g.name, comparison: lookup(g) }));
    const plan = P.planTrip(rows);
    const stale = isStale();
    if (plan.kind === 'none') return stale ? staleBanner() : null;
    const card = el('details', { class: 'trip' + (stale ? ' stale' : '') });
    card.open = ui.tripOpen;
    card.addEventListener('toggle', () => { ui.tripOpen = card.open; });
    const sum = el('summary');
    const n = list => list.length;
    const atTj = n(plan.tj) + n(plan.onlyTj), atWf = n(plan.wf) + n(plan.onlyWf);
    let head, sub;
    if (plan.kind === 'none') { head = 'No prices for these yet'; sub = ''; }
    else if (plan.kind === 'one-store') {
      const s = STORES[plan.store];
      head = el('span', {}, 'Just go to ', el('b', { class: `ink-${plan.store}` }, s.name));
      sub = plan.extra >= 0.5 ? `Splitting the trip would only save ~${money(plan.extra)}.` : 'It’s the better deal for this list.';
    } else if (plan.kind === 'split') {
      head = el('span', {}, 'Worth two stops: ', el('b', { class: 'ink-tj' }, `TJ's ×${atTj}`), ' · ', el('b', { class: 'ink-wf' }, `WF ×${atWf}`));
      sub = `Saves ~${money(plan.splitSaves)} vs. all at ${STORES[plan.versus].name}.`;
    } else {
      head = el('span', {}, 'Two stops needed: ', el('b', { class: 'ink-tj' }, `TJ's ×${atTj}`), ' · ', el('b', { class: 'ink-wf' }, `WF ×${atWf}`));
      sub = 'Some things are only at one store.';
    }
    sum.append(el('span', { class: 'trip-ico', 'aria-hidden': 'true' }, '🛍️'),
      el('span', { class: 'trip-txt' }, el('span', { class: 'trip-head' }, head), sub ? el('small', {}, sub) : null),
      el('span', { class: 'trip-more', 'aria-hidden': 'true' }, '▾'));
    card.append(sum);

    const col = (store, list, extra) => {
      const all = [...list, ...extra];
      if (!all.length) return null;
      return el('div', { class: `trip-col` },
        el('div', { class: `trip-col-h ink-${store}` }, `${STORES[store].name}`),
        el('ul', {}, all.map(r => el('li', {}, r.name))));
    };
    const body = el('div', { class: 'trip-body' });
    const cols = el('div', { class: 'trip-cols' },
      col('tj', plan.tj, plan.onlyTj), col('wf', plan.wf, plan.onlyWf));
    if (cols.children.length) body.append(cols);
    if (plan.same.length) body.append(el('p', {}, el('b', {}, 'Same price either place: '), plan.same.map(r => r.name).join(', ')));
    if (plan.unpriced.length) body.append(el('p', {}, el('b', {}, 'No price yet: '), plan.unpriced.map(r => r.name).join(', ')));
    body.append(el('p', { class: 'trip-fine' }, 'Compared by unit price (per lb, fl oz or each) from the price book. ≈ means sold by the piece at one store, so the weight is a guess.'));
    card.append(body);
    if (!stale) return card;
    return el('div', { class: 'trip-wrap' }, card, staleBanner());
  }

  function staleBanner() {
    const d = lastChecked();
    return el('a', { class: 'stale-note', href: '#prices' },
      `💲 Prices are from ${fmtDate(d)} (${daysSince(d)} days ago). Time for a price check!`);
  }

  // ---------- the 💲 page ----------
  function renderPage() {
    const root = $('pricesView');
    if (!root) return;
    if (!loaded) { root.replaceChildren(el('div', { class: 'empty' }, el('div', { class: 'big' }, '💲'), el('p', {}, 'Counting coins…'))); return; }

    const all = [...items.values()].map(it => ({ it, c: compareItem(it) }));
    const d = lastChecked();
    const count = k => all.filter(x => k(x.c)).length;
    const tjWins = count(c => c.winner === 'tj'), wfWins = count(c => c.winner === 'wf'), ties = count(c => c.winner === 'same');
    const onlyOne = count(c => c.status === 'only'), noPrice = count(c => c.status === 'none' || c.status === 'differ');

    const head = el('div', { class: 'pr-top' },
      el('h2', {}, 'Price book ', el('small', {}, `${items.size} things${d ? ` · checked ${fmtDate(d)}` : ''}`)),
      el('p', { class: 'pr-stores' },
        el('span', { class: 'ink-tj' }, "Trader Joe's"), ' 6th Ave  vs  ', el('span', { class: 'ink-wf' }, 'Whole Foods'), ' 7th Ave'));

    const filters = [
      ['all', 'All', items.size], ['tj', "TJ's cheaper", tjWins], ['wf', 'WF cheaper', wfWins],
      ['same', 'Same', ties], ['only', 'One store', onlyOne], ['none', 'Can’t compare', noPrice],
    ].filter(([id, , n]) => id === 'all' || n);
    const filterRow = el('div', { class: 'pr-filters', role: 'group', 'aria-label': 'Filter' }, filters.map(([id, label, n]) =>
      el('button', { class: `pr-chip f-${id}`, 'aria-pressed': String(ui.filter === id),
        onclick: () => { ui.filter = ui.filter === id && id !== 'all' ? 'all' : id; renderPage(); } }, label, el('span', {}, String(n)))));

    const search = el('input', { class: 'pr-search', type: 'search', placeholder: 'Find an item…', value: ui.query,
      'aria-label': 'Search the price book', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' });
    search.addEventListener('input', () => { ui.query = search.value; renderList(); });

    const listWrap = el('div', { class: 'pr-list' });
    function renderList() {
      const q = ui.query.trim().toLowerCase();
      const want = x => {
        if (q && !(x.it.name.toLowerCase().includes(q) || (x.it.look_for || '').toLowerCase().includes(q))) return false;
        const c = x.c;
        switch (ui.filter) {
          case 'tj': case 'wf': case 'same': return c.winner === ui.filter;
          case 'only': return c.status === 'only';
          case 'none': return c.status === 'none' || c.status === 'differ';
          default: return true;
        }
      };
      const shown = all.filter(want);
      const sections = [...new Set(all.map(x => x.it.section || 'Other'))];
      listWrap.replaceChildren(...sections.map(sec => {
        const rows = shown.filter(x => (x.it.section || 'Other') === sec).sort((a, b) => a.it.name.localeCompare(b.it.name));
        if (!rows.length) return null;
        return el('section', { class: 'pr-sec' },
          el('div', { class: 'pr-head-cols' }, el('h3', {}, sec), el('span', { class: 'ink-tj' }, "TJ's"), el('span', { class: 'ink-wf' }, 'WF')),
          el('ul', {}, rows.map(row)));
      }).filter(Boolean));
      if (!shown.length) listWrap.append(el('div', { class: 'empty' }, el('p', {}, 'Nothing matches.'),
        q ? el('button', { class: 'link', onclick: () => openTrack(ui.query.trim()) }, `+ Track “${ui.query.trim()}”`) : null));
    }
    renderList();

    const untracked = untrackedNames();
    const tools = el('div', { class: 'pr-tools' },
      el('h3', {}, '🗓️ Monthly price check'),
      el('ol', {},
        el('li', {}, el('button', { class: 'pr-btn', onclick: copyPrompt }, '📋 Copy the prompt'),
          ' and paste it into Claude in Chrome. It updates ', el('a', { href: SHEET_URL, target: '_blank', rel: 'noopener' }, 'the price sheet'), '.'),
        el('li', {}, 'When it’s done, select all in the sheet (⌘A), copy, then ',
          el('button', { class: 'pr-btn', onclick: openImport }, '📥 Paste it here'), '.')),
      untracked.length ? el('p', { class: 'pr-untracked' }, el('b', {}, 'Will be added next time: '), untracked.join(', ')) : null,
      el('button', { class: 'link', onclick: () => openTrack('') }, '+ Track another item'));

    root.replaceChildren(el('div', { class: 'notepad prices' },
      head, isStale() ? staleBanner() : null, el('div', { class: 'pr-bar' }, search), filterRow, listWrap, tools));
  }

  function cell(store, c, sp) {
    const td = el('div', { class: `pr-cell st-${store}` });
    if (!sp || sp.price == null) { td.classList.add('na'); td.append(el('span', { class: 'pr-price' }, '—'), el('small', {}, 'not listed')); return td; }
    const win = c.winner === store || (c.status === 'only' && c.onlyAt === store);
    if (win) td.classList.add('win');
    if (c.winner && c.winner !== 'same' && c.winner !== store) td.classList.add('lose');
    td.append(el('span', { class: 'pr-price' }, money(Number(sp.price)), win ? el('span', { class: 'pr-crown', 'aria-label': 'cheaper' }, ' ✓') : null),
      el('small', {}, sp.size || 'size?'));
    if (c.status === 'both') td.append(el('small', { class: 'pr-unit' }, (c.estimated ? '≈' : '') + unitLabel(c.unit[store], c.unit.kind)));
    if (sp.sale_price != null) td.append(el('small', { class: 'pr-sale' }, `${store === 'wf' ? 'Prime' : 'sale'} ${money(Number(sp.sale_price))}`));
    return td;
  }

  function row({ it, c }) {
    const sp = prices.get(it.id) || {};
    return el('li', {}, el('button', { class: 'pr-row', onclick: () => openEdit(it), 'aria-label': `${it.name}. Edit prices` },
      el('div', { class: 'pr-name' }, el('span', {}, it.name),
        it.look_for ? el('small', {}, it.look_for) : null,
        c.winner === 'same' ? el('small', { class: 'pr-tie' }, 'same price') : null),
      cell('tj', c, sp.tj), cell('wf', c, sp.wf)));
  }

  // Grocery-history items with no price-book match yet.
  function untrackedNames() {
    const out = [];
    for (const h of state.history.values()) {
      if (!P.matchItem(index, h.name) && !out.some(n => n.toLowerCase() === h.name.toLowerCase())) out.push(h.name);
    }
    for (const it of items.values()) {
      const s = prices.get(it.id);
      if (!s || (!s.tj && !s.wf)) if (!out.includes(it.name)) out.push(it.name);
    }
    return out.sort((a, b) => a.localeCompare(b));
  }

  // ---------- sheets ----------
  function sheet(title, sub, ...kids) {
    const close = () => { scrim.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    const scrim = el('div', { class: 'scrim', onclick: e => { if (e.target === scrim) close(); } },
      el('div', { class: 'sheet pr-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        el('h3', {}, title), sub ? el('p', {}, sub) : null, ...kids));
    document.body.append(scrim);
    document.addEventListener('keydown', onKey);
    return close;
  }
  const field = (label, value, props = {}) => {
    const input = el('input', { value: value ?? '', ...props });
    return { input, node: el('label', { class: 'field' }, el('span', {}, label), input) };
  };
  const num = v => { const x = parseFloat(String(v).replace(/[$,\s]/g, '')); return Number.isFinite(x) && x >= 0 ? x : null; };

  function openEdit(it) {
    const sp = prices.get(it.id) || {};
    const name = field('Item', it.name, { maxlength: 80 });
    const look = field('Look for', it.look_for, { placeholder: 'e.g. 1 lb bag, unsalted', maxlength: 80 });
    const stores = ['tj', 'wf'].map(s => {
      const r = sp[s] || {};
      const f = {
        product: field('Product', r.product, { maxlength: 120 }),
        price: field('Price', r.price ?? '', { inputmode: 'decimal', placeholder: '3.49' }),
        size: field('Size', r.size, { placeholder: '16 oz, per lb, each', maxlength: 40 }),
        sale: field(s === 'wf' ? 'Prime / sale' : 'Sale', r.sale_price ?? '', { inputmode: 'decimal' }),
      };
      const check = el('small', { class: 'pr-check' });
      const upd = () => { check.textContent = f.size.input.value && !P.parseSize(f.size.input.value) ? 'I can’t read that size, so it won’t be compared. Try “16 oz”, “2 lb”, “per lb” or “each”.' : ''; };
      f.size.input.addEventListener('input', upd); upd();
      return { s, f, node: el('fieldset', { class: `pr-store st-${s}` }, el('legend', {}, STORES[s].name),
        f.product.node, el('div', { class: 'pr-3' }, f.price.node, f.size.node, f.sale.node), check) };
    });
    const notes = field('Notes', it.notes, { maxlength: 300 });
    const when = sp.tj?.checked_at || sp.wf?.checked_at;
    const close = sheet(it.name, when ? `Last checked ${fmtDate(when)}${(sp.tj || sp.wf)?.updated_by ? ` by ${(sp.tj || sp.wf).updated_by}` : ''}` : 'Not priced yet',
      name.node, look.node, ...stores.map(x => x.node), notes.node,
      el('div', { class: 'pr-actions' },
        el('button', { class: 'btn', onclick: save }, 'Save'),
        el('button', { class: 'link pr-del', onclick: del }, 'Stop tracking')));
    async function save() {
      const newName = name.input.value.trim().replace(/\s+/g, ' ');
      if (!newName) { name.input.focus(); return; }
      const patch = { name: newName, name_key: cleanKey(newName), look_for: look.input.value.trim() || null, notes: notes.input.value.trim() || null };
      const clash = [...items.values()].find(x => x.name_key === patch.name_key && x.id !== it.id);
      if (clash) { toast(`“${clash.name}” is already tracked`); return; }
      const today = new Date().toLocaleDateString('en-CA');
      const ups = [], dels = [];
      for (const { s, f } of stores) {
        const was = sp[s] || {};
        const r = { item_id: it.id, store: s, product: f.product.input.value.trim() || null, price: num(f.price.input.value),
          size: f.size.input.value.trim() || null, sale_price: num(f.sale.input.value) };
        if (r.price == null && !r.product) { if (sp[s]) dels.push(s); continue; }
        const changed = ['product', 'price', 'size', 'sale_price'].some(k => String(was[k] ?? '') !== String(r[k] ?? ''));
        if (changed || !sp[s]) ups.push({ ...r, checked_at: today, updated_by: state.me });
      }
      close();
      Object.assign(it, patch);
      for (const u of ups) { if (!prices.has(it.id)) prices.set(it.id, {}); prices.get(it.id)[u.store] = u; }
      for (const s of dels) delete prices.get(it.id)[s];
      reindex(); renderPage(); render();
      const results = await Promise.all([
        db.from('price_items').update(patch).eq('id', it.id),
        ups.length ? db.from('store_prices').upsert(ups) : { error: null },
        dels.length ? db.from('store_prices').delete().eq('item_id', it.id).in('store', dels) : { error: null },
      ]);
      const err = results.find(r => r.error);
      if (err) { console.error(err.error); toast('Oops, that didn’t save. Try again?'); refresh(); }
      else toast('Saved 💲');
    }
    async function del() {
      close();
      const keep = { it, sp: prices.get(it.id) };
      items.delete(it.id); prices.delete(it.id); reindex(); renderPage(); render();
      const { error } = await db.from('price_items').delete().eq('id', it.id);
      if (error) { toast('Oops, that didn’t save. Try again?'); refresh(); return; }
      toast(`Stopped tracking ${it.name}`, { label: 'Undo', fn: async () => {
        items.set(it.id, keep.it); if (keep.sp) prices.set(it.id, keep.sp); reindex(); renderPage(); render();
        const { id, name, name_key, look_for, section, notes } = keep.it;
        const a = await db.from('price_items').insert({ id, name, name_key, look_for, section, notes });
        const rows = Object.values(keep.sp || {});
        const b = rows.length ? await db.from('store_prices').insert(rows) : { error: null };
        if (a.error || b.error) { toast('Couldn’t undo 😢'); refresh(); }
      } });
    }
  }

  const SECTIONS = ['Produce', 'Meat, seafood, dairy & eggs', 'Pantry', 'Frozen, snacks, drinks & bakery'];
  function sectionFor(name) {
    const cat = guessCategory(name, state.overrides);
    if (cat === 'produce') return SECTIONS[0];
    if (['meat', 'dairy', 'deli'].includes(cat)) return SECTIONS[1];
    if (['frozen', 'snacks', 'drinks', 'bakery'].includes(cat)) return SECTIONS[3];
    return SECTIONS[2];
  }
  function openTrack(prefill) {
    const name = field('What should we price?', prefill, { maxlength: 80, placeholder: 'e.g. frozen mango' });
    const close = sheet('Track an item', 'It gets looked up in the next monthly price check, or you can add prices yourself.',
      name.node, el('button', { class: 'btn', onclick: go }, 'Track it'));
    name.input.focus();
    name.input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    async function go() {
      const n = name.input.value.trim().replace(/\s+/g, ' ');
      if (!n) return;
      const key = cleanKey(n);
      const existing = [...items.values()].find(x => x.name_key === key);
      close();
      if (existing) { openEdit(existing); return; }
      const it = { id: crypto.randomUUID(), name: n, name_key: key, section: sectionFor(n), look_for: null, notes: null };
      items.set(it.id, it); reindex(); ui.query = ''; renderPage(); render();
      const { error } = await db.from('price_items').insert(it);
      if (error) { console.error(error); toast('Oops, that didn’t save. Try again?'); items.delete(it.id); reindex(); renderPage(); return; }
      openEdit(it);
    }
  }

  // ---------- monthly refresh ----------
  function refreshPrompt() {
    const month = new Date().toLocaleDateString('en-CA').slice(0, 7);
    const extra = untrackedNames();
    return `Please update my grocery price-comparison Google Sheet with this month's prices. Work through it on your own until every row is done; don't stop to ask me questions, follow the rules below whenever you're unsure.

THE SHEET: ${SHEET_URL}
Each row is one grocery item. Column B is the item, column C ("look for") says which form or size to pick. You fill in columns E-N.
${extra.length ? `
FIRST, add these items as new rows at the bottom, if they're not already in the sheet (fill in A = next number, B = item, D = the section that fits best: Produce / Meat, seafood, dairy & eggs / Pantry / Frozen, snacks, drinks & bakery; leave status blank):
${extra.map(n => `- ${n}`).join('\n')}
` : ''}
THE STORES (Chelsea, Manhattan, zip 10011):
- Trader Joe's Chelsea, 675 6th Ave. Search on traderjoes.com.
- Whole Foods Market Chelsea, 250 7th Ave. Search on wholefoodsmarket.com with the store set to Chelsea. If it shows no prices there, use Amazon's Whole Foods storefront with delivery set to 10011.

FOR EACH ROW whose status (column N) is not "done ${month}":
1. Look up the item at Trader Joe's. If column E already names a product, check that same product first; if it's gone, pick the closest everyday match: the store's own brand, regular (not organic) unless only organic exists, close to the size in "look for".
   Fill in: E = product name, F = regular price as a plain number (e.g. 3.49), G = package size exactly as listed (e.g. 16 oz, 1 lb, each, per lb), H = sale price only if there is one (otherwise clear it).
2. Same at Whole Foods: I = product name, J = price, K = size, L = sale or Prime-member price if any (otherwise clear it).
3. If a store doesn't carry it or shows no price, clear that store's columns and write "TJ: not listed" or "WF: not listed" in M (notes). Never guess a price.
4. Set N (status) to "done ${month}", then move on.

RULES:
- Save as you go: write each row into the sheet right after you look it up.
- Normal pace, one search at a time. Don't sign in to any store, add to cart, or buy anything.
- If a store shows a CAPTCHA, "verify you're human" page or login wall, don't try to get around it. Write "TJ: blocked" or "WF: blocked" in notes and keep going with the other store. If it blocks you 3 times in a row, stop checking that store for the remaining rows.
- If a page won't load, try once more, then note it and move on.
- Don't change the item names or the column headers.

When every row says "done ${month}", tell me how many rows changed price, and anything that went wrong.`;
  }
  async function copyPrompt() {
    const text = refreshPrompt();
    try { await navigator.clipboard.writeText(text); toast('Prompt copied! Paste it into Claude in Chrome 📋'); }
    catch {
      const ta = el('textarea', { class: 'pr-paste', readonly: '' }); ta.value = text;
      sheet('Copy this prompt', 'Your browser wouldn’t let me copy it. Select all, copy, and paste it into Claude in Chrome.', ta);
      ta.select();
    }
  }

  function openImport() {
    const ta = el('textarea', { class: 'pr-paste', placeholder: 'Paste the whole sheet here, header row included…', spellcheck: 'false' });
    const msg = el('p', { class: 'pr-msg', role: 'status' });
    const go = el('button', { class: 'btn', disabled: '' }, 'Import');
    let parsed = null;
    ta.addEventListener('input', () => {
      parsed = P.parseSheet(ta.value);
      if (parsed.error) { msg.textContent = ta.value.trim() ? parsed.error : ''; go.disabled = true; return; }
      const has = s => parsed.items.filter(i => i[s].price != null).length;
      const isNew = parsed.items.filter(i => ![...items.values()].some(x => x.name_key === i.name_key)).length;
      msg.textContent = `Found ${parsed.items.length} items: ${has('tj')} with a TJ's price, ${has('wf')} with a WF price${isNew ? `, ${isNew} new` : ''}.`;
      go.disabled = !parsed.items.length;
    });
    const close = sheet('Paste from the sheet', 'In the Google Sheet press ⌘A (Ctrl+A) then ⌘C, and paste here. Prices in the paste replace what’s in the app.', ta, msg, go);
    ta.focus();
    go.onclick = async () => {
      go.disabled = true; go.textContent = 'Importing…';
      const ok = await importRows(parsed.items);
      if (ok) close(); else { go.disabled = false; go.textContent = 'Import'; }
    };
  }
  async function importRows(rows) {
    const today = new Date().toLocaleDateString('en-CA');
    const byKey = new Map();
    for (const r of rows) if (r.name_key && !byKey.has(r.name_key)) byKey.set(r.name_key, r);
    const list = [...byKey.values()];
    const { data, error } = await db.from('price_items')
      .upsert(list.map(r => ({ name: r.name, name_key: r.name_key, look_for: r.look_for, section: r.section || sectionFor(r.name), notes: r.notes })), { onConflict: 'name_key' })
      .select('id, name_key');
    if (error) { console.error(error); toast('Import failed 😢 Nothing was changed.'); return false; }
    const idOf = new Map(data.map(d => [d.name_key, d.id]));
    const ups = [], dels = [];
    for (const r of list) {
      const id = idOf.get(r.name_key);
      for (const s of ['tj', 'wf']) {
        const x = r[s];
        if (x.price == null && !x.product) dels.push({ id, s });
        else ups.push({ item_id: id, store: s, product: x.product, price: x.price, size: x.size, sale_price: x.sale_price, checked_at: today, updated_by: state.me });
      }
    }
    const u = ups.length ? await db.from('store_prices').upsert(ups) : { error: null };
    if (u.error) { console.error(u.error); toast('Import half-finished 😬 Try again.'); refresh(); return false; }
    for (const s of ['tj', 'wf']) {
      const ids = dels.filter(d => d.s === s).map(d => d.id);
      if (ids.length) await db.from('store_prices').delete().eq('store', s).in('item_id', ids);
    }
    toast(`Updated ${list.length} prices 💲`);
    await refresh();
    return true;
  }

  return { start, stop, refresh, lookup, priceLine, tripCard, isStale, renderPage };
})();
