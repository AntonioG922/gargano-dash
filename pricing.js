// Price comparison between Trader Joe's and Whole Foods. Pure logic, no DOM, so it can be tested in node.
// Needs categories.js (Aisles) for cleanKey/byId.
(function (root) {
  const Aisles = typeof module !== 'undefined' && module.exports ? require('./categories.js') : root.Aisles;
  const { cleanKey } = Aisles;

  const STORES = {
    tj: { id: 'tj', name: "Trader Joe's", short: 'TJ', color: '#c8553d' },
    wf: { id: 'wf', name: 'Whole Foods', short: 'WF', color: '#2f7a55' },
  };
  const SAME_WITHIN = 0.03;      // prices within 3% count as the same
  const WORTH_SPLITTING = 5;     // dollars a second store has to save to be worth the walk

  // Typical weight (lb) of one, for produce one store sells "each" and the other "per lb".
  const AVG_LB = {
    bananas: .4, apples: .55, avocados: .4, lemons: .25, limes: .15, 'navel oranges': .5, 'yellow onions': .75,
    'red onions': .5, 'russet potatoes': .6, 'sweet potatoes': .6, mango: .75, cucumbers: .7, 'bell peppers': .4,
    zucchini: .5, pineapple: 3.5, cauliflower: 2, garlic: .12, 'broccoli crowns': .5, 'roma tomatoes': .2,
    'jalapeños': .05, ginger: .25, 'butter lettuce': .4, celery: 1.5, 'romaine hearts': .375,
    'scallions / green onions': .25, clementines: .2,
  };
  const AVG = Object.fromEntries(Object.entries(AVG_LB).map(([k, v]) => [cleanKey(k), v]));

  // "24 oz" -> {qty: 24, dim: 'oz'}; "per lb" -> {qty: 16, dim: 'oz', perLb: true}; "each" -> {qty: 1, dim: 'ct'}
  const VOL = { 'fl oz': 1, oz: 1, pint: 16, pt: 16, quart: 32, qt: 32, gallon: 128, gal: 128, l: 33.8, liter: 33.8, ml: 0.0338 };
  const WT = { lb: 16, lbs: 16, pound: 16, pounds: 16, g: 0.03527, kg: 35.27 };
  const CT = { ct: 1, count: 1, each: 1, ea: 1, bags: 1, bag: 1, bunch: 1, head: 1, doz: 12, dozen: 12, pack: 1, pk: 1 };
  function parseSize(text) {
    const s = String(text || '').toLowerCase().trim().replace(/\s+/g, ' ');
    if (!s || s === 'null' || s === 'n/a') return null;
    if (/^per (lb|pound)$/.test(s)) return { qty: 16, dim: 'oz', kind: 'wt', perLb: true };
    // "6 ct x 4 oz", "12 ct x 12 fl oz"
    let m = s.match(/^([\d.]+) ?(?:ct|pk|pack)? ?x ?([\d.]+) ?(fl oz|oz|lb)$/);
    if (m) return { qty: +m[1] * +m[2] * (m[3] === 'lb' ? 16 : 1), dim: 'oz', kind: m[3] === 'fl oz' ? 'vol' : 'wt' };
    m = s.match(/^([\d.]+)? ?([a-z. ]+)$/);
    if (!m) return null;
    const n = m[1] ? +m[1] : 1, u = m[2].replace(/\.$/, '').trim();
    if (!(n > 0)) return null;
    if (u in VOL) return { qty: n * VOL[u], dim: 'oz', kind: u === 'oz' ? 'wt' : 'vol' };
    if (u in WT) return { qty: n * WT[u], dim: 'oz', kind: 'wt' };
    if (u in CT) return { qty: n * CT[u], dim: 'ct' };
    return null;
  }

  // One store's offer, in comparable terms.
  function offer(sp, key) {
    if (!sp || sp.price == null || sp.price === '') return null;
    const price = Number(sp.price);
    let size = parseSize(sp.size);
    if (!size) size = { qty: 1, dim: 'ct', unknown: true };
    return { store: sp.store, price, sale: sp.sale_price != null && sp.sale_price !== '' ? Number(sp.sale_price) : null,
      product: sp.product, sizeText: sp.size, ...size, key };
  }
  // Put two offers in the same unit, if possible.
  function align(a, b, key) {
    if (a.dim === b.dim && !a.unknown && !b.unknown) return [a, b, false];
    const w = AVG[key];
    if (w && !a.unknown && !b.unknown) {
      const toOz = o => (o.dim === 'ct' ? { ...o, qty: o.qty * w * 16, dim: 'oz', kind: 'wt', estimated: true } : o);
      return [toOz(a), toOz(b), true];
    }
    return [a, b, null];
  }

  // Compare one price-book item. `stores` = { tj: storePriceRow, wf: storePriceRow }.
  // `want` (optional) = how much is needed, in the item's unit: { qty, dim } (e.g. 48 oz, or 3 ct).
  function compare(item, stores, want) {
    const key = item.name_key;
    const tj = offer(stores.tj && { ...stores.tj, store: 'tj' }, key);
    const wf = offer(stores.wf && { ...stores.wf, store: 'wf' }, key);
    const res = { item, tj, wf, winner: null, comparable: false, savings: 0, pct: 0, estimated: false };
    if (!tj && !wf) return { ...res, status: 'none' };
    if (!tj || !wf) return { ...res, status: 'only', onlyAt: tj ? 'tj' : 'wf' };
    const [a, b, est] = align(tj, wf, key);
    if (est === null) return { ...res, status: 'differ' };
    const ua = a.price / a.qty, ub = b.price / b.qty;
    const lo = Math.min(ua, ub), hi = Math.max(ua, ub);
    // How much you'd buy: what you asked for, else the smaller of the two packages.
    let ref = Math.min(a.qty, b.qty);
    if (want?.dim && want.dim === a.dim) ref = want.qty;
    else if (want?.packages) ref *= want.packages;
    const pct = (hi - lo) / hi;
    const winner = pct <= SAME_WITHIN ? 'same' : ua < ub ? 'tj' : 'wf';
    return { ...res, status: 'both', comparable: true, estimated: !!est, winner, pct,
      unit: { tj: ua, wf: ub, dim: a.dim, kind: a.kind === 'vol' || b.kind === 'vol' ? 'vol' : a.dim === 'oz' ? 'wt' : 'ct' },
      savings: winner === 'same' ? 0 : (hi - lo) * ref, ref };
  }

  // ---------- matching a grocery-list item to the price book ----------
  const words = k => (k ? k.split(' ') : []);
  const containsSeq = (hay, needle) => (' ' + hay + ' ').includes(' ' + needle + ' ');
  function aliasesOf(name) {
    // "scallions / green onions", "cherry or grape tomatoes", "jam or preserves"
    const parts = name.split(/\s+\/\s+|\s+or\s+/i).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) return [cleanKey(name)];
    const last = words(cleanKey(parts[parts.length - 1]));
    const head = last[last.length - 1];
    const out = [cleanKey(name)];
    for (const p of parts) {
      const k = cleanKey(p);
      out.push(k);
      if (words(k).length === 1 && last.length > 1) out.push(k + ' ' + head); // "cherry" -> "cherry tomato"
    }
    return [...new Set(out.filter(Boolean))];
  }
  function buildIndex(items) {
    return items.map(it => ({ it, keys: aliasesOf(it.name) }));
  }
  // Exact name > the price-book name is inside the list item ("organic baby spinach" -> baby spinach)
  // > the list item is inside the price-book name ("potatoes" -> russet potatoes). Ties are left unmatched.
  function matchItem(index, groceryName) {
    const g = cleanKey(groceryName);
    if (!g) return null;
    let best = null, bestScore = -1, tie = false;
    for (const { it, keys } of index) {
      for (const k of keys) {
        let score = -1;
        if (k === g) score = 1000;
        else if (containsSeq(g, k)) score = 500 + words(k).length * 10;
        else if (containsSeq(k, g) && words(g)[words(g).length - 1] === words(k)[words(k).length - 1]) score = 100 - words(k).length;
        if (score > bestScore) { best = it; bestScore = score; tie = false; }
        else if (score === bestScore && score >= 0 && best !== it) tie = true;
      }
    }
    return bestScore >= 0 && !tie ? best : null;
  }

  // What the grocery list asks for, in price-book terms: "3 lb" -> 48 oz, "2 dozen" -> 24 ct,
  // "x2" or "2 cans" -> 2 packages of whatever the store sells.
  function wantFrom(quantity, unit) {
    if (quantity == null || !(Number(quantity) > 0)) return null;
    const q = Number(quantity);
    const oz = { lb: 16, oz: 1, 'fl oz': 1, g: 0.03527, kg: 35.27, gal: 128, qt: 32, pt: 16, l: 33.8, ml: 0.0338 };
    if (unit && unit in oz) return { qty: q * oz[unit], dim: 'oz' };
    if (unit === 'ct') return { qty: q, dim: 'ct' };
    if (unit === 'dozen') return { qty: q * 12, dim: 'ct' };
    if (unit === 'n-pack') return { qty: q, dim: 'ct' };
    return { packages: q };
  }

  // ---------- the trip ----------
  // rows: [{ name, comparison }] for unchecked list items. Returns a plan to show at the top of the list.
  function planTrip(rows) {
    const tj = [], wf = [], same = [], onlyWf = [], onlyTj = [], unpriced = [];
    let extraIfAllWf = 0, extraIfAllTj = 0;
    for (const r of rows) {
      const c = r.comparison;
      if (!c || c.status === 'none' || c.status === 'differ') { unpriced.push(r); continue; }
      if (c.status === 'only') { (c.onlyAt === 'wf' ? onlyWf : onlyTj).push(r); continue; }
      if (c.winner === 'tj') { tj.push(r); extraIfAllWf += c.savings; }
      else if (c.winner === 'wf') { wf.push(r); extraIfAllTj += c.savings; }
      else same.push(r);
    }
    const needWf = onlyWf.length > 0, needTj = onlyTj.length > 0;
    const plan = { tj, wf, same, onlyWf, onlyTj, unpriced, extraIfAllWf, extraIfAllTj,
      splitSaves: 0, store: null, split: false };
    const priced = tj.length + wf.length + same.length + onlyWf.length + onlyTj.length;
    if (!priced) return { ...plan, kind: 'none' };
    // Which single store costs least extra (a store is only possible if it carries everything).
    const options = [];
    if (!needWf) options.push({ store: 'tj', extra: extraIfAllTj });
    if (!needTj) options.push({ store: 'wf', extra: extraIfAllWf });
    options.sort((a, b) => a.extra - b.extra);
    const single = options[0];
    if (!single) return { ...plan, kind: 'must-split', split: true, splitSaves: 0 };
    if (single.extra < WORTH_SPLITTING) return { ...plan, kind: 'one-store', store: single.store, extra: single.extra };
    return { ...plan, kind: 'split', split: true, splitSaves: single.extra, versus: single.store };
  }

  // ---------- money ----------
  const money = n => (n < 0.995 && n > 0 ? `${Math.round(n * 100)}¢` : `$${n.toFixed(2)}`);
  // Shelf-tag style: weight per lb, liquids per fl oz, everything else each.
  function unitLabel(unitPrice, kind) {
    if (kind === 'ct') return `${money(unitPrice)}/ea`;
    if (kind === 'vol') return `${(unitPrice * 100).toFixed(unitPrice < 0.1 ? 1 : 0)}¢/fl oz`;
    return `${money(unitPrice * 16)}/lb`;
  }

  // ---------- import from the Google Sheet (copied cells are tab-separated; CSV also works) ----------
  function parseTable(text) {
    const t = String(text).replace(/\r\n?/g, '\n').trim();
    if (!t) return [];
    const delim = t.split('\n')[0].includes('\t') ? '\t' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) {
        if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"' && cell === '') q = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    row.push(cell); rows.push(row);
    return rows;
  }
  function parseSheet(text) {
    const rows = parseTable(text);
    if (rows.length < 2) return { items: [], error: 'Nothing to import. Copy the whole sheet, including the header row.' };
    const h = rows[0].map(x => x.trim().toLowerCase());
    const col = name => h.indexOf(name);
    const need = ['item', 'tj price', 'wf price'];
    const missing = need.filter(n => col(n) < 0);
    if (missing.length) return { items: [], error: `The header row is missing: ${missing.join(', ')}.` };
    const get = (r, name) => (col(name) >= 0 ? (r[col(name)] || '').trim() : '');
    const num = s => { const v = parseFloat(String(s).replace(/[$,]/g, '')); return Number.isFinite(v) && v >= 0 ? v : null; };
    const items = [];
    for (const r of rows.slice(1)) {
      const name = get(r, 'item');
      if (!name) continue;
      const store = p => ({ product: get(r, `${p} product`) || null, price: num(get(r, `${p} price`)),
        size: get(r, `${p} size`) || null, sale_price: num(get(r, `${p} sale price`)) });
      items.push({ name, name_key: cleanKey(name), look_for: get(r, 'look for') || null, section: get(r, 'section') || null,
        notes: get(r, 'notes') || null, status: get(r, 'status'), tj: store('tj'), wf: store('wf') });
    }
    return { items };
  }

  const api = { STORES, parseSize, compare, aliasesOf, buildIndex, matchItem, wantFrom, planTrip, money, unitLabel,
    parseTable, parseSheet, WORTH_SPLITTING };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Pricing = api;
})(this);
