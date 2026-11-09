// Plant tracker. Uses globals from index.html: db, el, toast, state, colorFor, $.
const Plants = (() => {
  let plants = new Map();     // id -> plant row
  let waterings = [];         // newest first
  let channel = null, tick = null, started = false;
  const cards = new Map();    // plant id -> { root, refs }

  const DAY = 86400000;
  const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
  const fmtDay = d => new Date(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  function ago(days) {
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 14) return `${days} days ago`;
    const w = Math.round(days / 7);
    return `${w} weeks ago`;
  }

  // ---------- the plant drawing ----------
  // Everything that moves is drawn with its base at the soil (150,245) so it pivots there.
  function leafSvg({ a, L, H, W, back, dur, delay, split }) {
    const x = 150, y0 = 245 - L, y1 = y0 - H;
    const blade = `M${x},${y0} C${x + W},${y0 - H * .12} ${x + W * .95},${y1 + H * .25} ${x},${y1} ` +
                  `C${x - W * .95},${y1 + H * .25} ${x - W},${y0 - H * .12} ${x},${y0} Z`;
    let veins = '';
    for (let k = 1; k <= 4; k++) {
      const y = y0 - H * k / 5.2;
      veins += `<path class="vein" d="M${x},${y} L${x + W * .62},${y - H * .07} M${x},${y} L${x - W * .62},${y - H * .07}"/>`;
    }
    // White birds of paradise get little splits in their leaves.
    const s = split ? `<path class="split" d="M${x + split * W * .82},${y0 - H * .5} L${x + split * W * .38},${y0 - H * .55}"/>
                       <path class="split" d="M${x + split * W * .7},${y0 - H * .75} L${x + split * W * .3},${y0 - H * .79}"/>` : '';
    return `<g class="leaf${back ? ' back' : ''}" style="--a:${a}; --dir:${Math.sign(a) || 1}">
      <g class="sway" style="--dur:${dur}s; --delay:${delay}s">
        <path class="stemline" d="M${x},245 Q${x + 2},${245 - L / 2} ${x},${y0 + 2}"/>
        <path class="blade" d="${blade}"/>
        ${veins}${s}
        <path class="midrib" d="M${x},${y0} L${x},${y1 + 8}"/>
      </g></g>`;
  }

  function plantSvg() {
    const back = [
      { a: -44, L: 60, H: 105, W: 27, back: 1, dur: 4.6, delay: -1.2, split: -1 },
      { a: 40, L: 70, H: 110, W: 29, back: 1, dur: 5.1, delay: -2.5, split: 1 },
    ].map(leafSvg).join('');
    const front = [
      { a: -20, L: 88, H: 128, W: 33, dur: 4.2, delay: -.4, split: 1 },
      { a: 6, L: 98, H: 132, W: 34, dur: 4.8, delay: -3.1, split: -1 },
      { a: 26, L: 78, H: 118, W: 31, dur: 4.4, delay: -1.9 },
      { a: 58, L: 44, H: 86, W: 25, dur: 5.4, delay: -.9, split: -1 },
    ].map(leafSvg).join('');

    // The white flower: a dark navy "beak" with white petals fanning out of it.
    const flower = `<g class="flower"><g class="sway" style="--dur:3.8s; --delay:-2s">
      <path class="stemline" d="M150,245 Q146,170 150,96"/>
      <path d="M152,96 C132,82 104,76 76,84 C98,96 128,104 152,96 Z" fill="var(--flower-beak)"/>
      <path d="M150,95 C136,88 114,84 92,86" stroke="#6b7aa0" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse class="petal" cx="104" cy="58" rx="7" ry="26" transform="rotate(-30 104 58)"/>
      <ellipse class="petal" cx="116" cy="52" rx="7" ry="29" transform="rotate(-9 116 52)"/>
      <ellipse class="petal" cx="128" cy="58" rx="6" ry="23" transform="rotate(16 128 58)"/>
      <path d="M114,82 C109,70 106,56 105,42" stroke="#5a5ba8" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g></g>`;

    const faces = `
      <g class="face happy">
        <path class="face-line" d="M127,291 q6,-7 12,0 M161,291 q6,-7 12,0"/>
        <path class="face-line" d="M140,302 q10,10 20,0" />
      </g>
      <g class="face ok">
        <circle class="face-dot blink" cx="133" cy="290" r="4"/><circle class="face-dot blink" cx="167" cy="290" r="4"/>
        <path class="face-line" d="M142,302 q8,6 16,0"/>
      </g>
      <g class="face thirsty">
        <circle class="face-dot blink" cx="133" cy="291" r="4"/><circle class="face-dot blink" cx="167" cy="291" r="4"/>
        <path class="face-line" d="M142,305 q4,-3 8,0 q4,3 8,0"/>
        <path class="sweat" d="M183,276 q4,7 0,10 q-4,-3 0,-10 Z"/>
      </g>
      <g class="face parched">
        <path class="face-line" d="M126,287 l11,-4 M174,287 l-11,-4"/>
        <circle class="face-dot" cx="133" cy="293" r="4"/><circle class="face-dot" cx="167" cy="293" r="4"/>
        <path class="face-line" d="M141,309 q9,-8 18,0"/>
        <path class="sweat" d="M185,272 q5,8 0,12 q-5,-4 0,-12 Z"/>
      </g>`;

    const sparkles = [[60, 70, 0], [238, 110, 1.1], [74, 190, 2.1], [232, 30, .6]]
      .map(([x, y, d]) => `<path class="sparkle" style="animation-delay:${d}s; transform-origin:${x}px ${y}px"
        d="M${x},${y - 7} Q${x + 1.5},${y - 1.5} ${x + 7},${y} Q${x + 1.5},${y + 1.5} ${x},${y + 7} Q${x - 1.5},${y + 1.5} ${x - 7},${y} Q${x - 1.5},${y - 1.5} ${x},${y - 7} Z"/>`).join('');

    // Watering can (only shows during the watering moment) + water drops from its spout.
    const can = `<g class="can"><g class="can-tilt">
        <path d="M206,52 L176,30" stroke="var(--water-dark)" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="174" cy="29" rx="5" ry="8" transform="rotate(-50 174 29)" fill="var(--water-dark)"/>
        <rect x="200" y="40" width="56" height="44" rx="12" fill="var(--water)"/>
        <path d="M216,40 q12,-22 26,0" stroke="var(--water-dark)" stroke-width="6" fill="none" stroke-linecap="round"/>
        <rect x="206" y="50" width="12" height="22" rx="6" fill="rgba(255,255,255,.35)"/>
      </g></g>`;
    // Each drop sits at the spout in an outer <g>; the inner path does the falling
    // (a CSS animation would otherwise wipe out the position).
    const drops = `<g class="drops">${[0, .1, .2, .3, .4, .5, .6, .7].map((d, i) =>
      `<g transform="translate(${162 + (i % 3) * 5},${88 + (i % 2) * 6})"><path class="drop" style="--d:${.7 + d}s"
        d="M0,0 q4,7 0,10 q-4,-3 0,-10 Z"/></g>`).join('')}</g>`;

    return `<svg class="plant-svg" viewBox="0 0 300 345" role="img" aria-label="Your white bird of paradise">
      ${sparkles}
      <g class="whole">
        ${back}${front}${flower}
        <ellipse class="soil" cx="150" cy="242" rx="47" ry="7"/>
        <path class="pot" d="M106,256 L194,256 L183,328 Q182,336 174,336 L126,336 Q118,336 117,328 Z"/>
        <path class="pot-shine" d="M116,262 L126,262 L121,320 Z"/>
        <rect class="pot-rim" x="98" y="240" width="104" height="22" rx="7"/>
        <ellipse class="blush" cx="122" cy="300" rx="8" ry="4.5"/>
        <ellipse class="blush" cx="178" cy="300" rx="8" ry="4.5"/>
        ${faces}
      </g>
      ${can}${drops}
    </svg>`;
  }

  // ---------- mood ----------
  function statusFor(plant) {
    const last = waterings.find(w => w.plant_id === plant.id);
    const every = plant.water_every_days;
    if (!last) return { mood: 'ok', droop: .25, pill: 'new', pillText: '🌱 Say hi to your plant!', last: null, every };
    const days = daysBetween(last.watered_at, new Date());
    const left = every - days;
    let mood, droop, pillText;
    if (left > every / 2) { mood = 'happy'; droop = 0; pillText = '💚 Happy & hydrated'; }
    else if (left > 2) { mood = 'ok'; droop = .15; pillText = '🙂 Doing just fine'; }
    else if (left > 0) { mood = 'thirsty'; droop = .45; pillText = '😗 Getting thirsty…'; }
    else { mood = 'parched'; droop = Math.min(1, .75 + (-left) * .06); pillText = left === 0 ? '🥺 Water me today!' : '🥺 So thirsty!'; }
    return { mood, droop, pill: mood, pillText, last, days, left, every };
  }

  // ---------- card ----------
  function buildCard(plant) {
    const r = {};
    const root = el('section', { class: 'notepad plant-card' },
      r.nameRow = el('div', { class: 'plant-name-row' }),
      el('p', { class: 'species' }, 'WHITE BIRD OF PARADISE'),
      r.stage = el('div', { class: 'stage' }),
      r.pill = el('span', { class: 'mood-pill' }),
      r.last = el('p', { class: 'last-watered' }),
      r.next = el('p', { class: 'next-drink' }),
      el('div', { class: 'tank', role: 'meter', 'aria-label': 'Water left' }, r.tank = el('span')),
      r.tankLabel = el('div', { class: 'tank-label' }),
      r.btn = el('button', { class: 'water-btn', onclick: () => water(plant.id) },
        el('span', { class: 'drop-ico', 'aria-hidden': 'true' }, '💧'), 'I watered it!'),
      r.actions = el('div', { class: 'small-actions' }),
      el('div', { class: 'log' }, el('h3', {}, 'Recent sips'), r.log = el('ul')),
    );
    r.stage.innerHTML = plantSvg();
    r.svg = r.stage.querySelector('svg');
    r.hearts = el('div', { class: 'hearts', 'aria-hidden': 'true' });
    r.stage.append(r.hearts);
    r.editing = false;
    cards.set(plant.id, { root, r });
    return cards.get(plant.id);
  }

  function renderName(plant, r) {
    if (r.editing) return;
    r.nameRow.replaceChildren(
      el('h2', { class: 'plant-name' }, plant.name),
      el('button', { class: 'mini', title: 'Rename', 'aria-label': `Rename ${plant.name}`, onclick: () => startRename(plant, r) }, '✏️'));
  }
  function startRename(plant, r) {
    r.editing = true;
    const inp = el('input', { class: 'plant-name-input', maxlength: '60', 'aria-label': 'Plant name' });
    inp.value = plant.name;
    let done = false;
    const finish = save => {
      if (done) return; done = true; r.editing = false;
      const name = inp.value.trim();
      if (save && name && name !== plant.name) {
        const was = plant.name; plant.name = name;
        save_(() => db.from('plants').update({ name }).eq('id', plant.id), () => { plant.name = was; });
        toast(`Hi, ${name}! 🌿`);
      }
      render();
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); });
    inp.addEventListener('blur', () => finish(true));
    r.nameRow.replaceChildren(inp);
    inp.focus(); inp.select();
  }

  function renderActions(plant, r) {
    if (r.backdating) return;
    r.actions.replaceChildren(
      el('span', { class: 'stepper' }, 'Water every',
        el('button', { 'aria-label': 'Less often', onclick: () => setEvery(plant, -1) }, '−'),
        el('b', {}, String(plant.water_every_days)),
        el('button', { 'aria-label': 'More often', onclick: () => setEvery(plant, 1) }, '+'),
        plant.water_every_days === 1 ? 'day' : 'days'),
      el('button', { class: 'link', onclick: () => startBackdate(plant, r) }, 'Watered on another day?'));
  }
  function startBackdate(plant, r) {
    r.backdating = true;
    const today = new Date(); const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const inp = el('input', { type: 'date', max: iso(today), 'aria-label': 'Day it was watered' });
    inp.value = iso(new Date(today.getTime() - DAY));
    const close = () => { r.backdating = false; render(); };
    r.actions.replaceChildren(el('span', { class: 'backdate' }, 'Watered on', inp,
      el('button', { class: 'link', onclick: () => {
        if (!inp.value) return;
        const [y, m, d] = inp.value.split('-').map(Number);
        const when = new Date(y, m - 1, d, 12);
        if (when > new Date()) { toast('That day hasn’t happened yet 🙂'); return; }
        close(); water(plant.id, when);
      } }, 'Save'),
      el('button', { class: 'link', onclick: close }, 'Cancel')));
    inp.focus();
  }

  function renderLog(plant, r) {
    const mine = waterings.filter(w => w.plant_id === plant.id).slice(0, 6);
    if (!mine.length) { r.log.replaceChildren(el('li', { class: 'empty-log' }, 'No waterings yet. Tap the button after you water!')); return; }
    r.log.replaceChildren(...mine.map(w => {
      const who = w.watered_by || '?';
      return el('li', {},
        el('span', { class: 'when' }, fmtDay(w.watered_at)),
        el('span', { class: 'ago' }, ago(daysBetween(w.watered_at, new Date()))),
        el('span', { class: 'who', style: `background:${colorFor(who)}`, title: `watered by ${who}` }, who[0].toUpperCase()),
        el('button', { class: 'mini', title: 'Remove this entry', 'aria-label': `Remove watering on ${fmtDay(w.watered_at)}`, onclick: () => unwater(w) }, '✕'));
    }));
  }

  function render() {
    const view = $('plantsView');
    if (!plants.size) { view.replaceChildren(); cards.clear(); return; }
    const list = [...plants.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
    for (const id of [...cards.keys()]) if (!plants.has(id)) cards.delete(id);
    const roots = list.map(p => (cards.get(p.id) || buildCard(p)).root);
    if (roots.some((n, i) => view.children[i] !== n) || view.children.length !== roots.length) view.replaceChildren(...roots);

    for (const plant of list) {
      const { r } = cards.get(plant.id);
      const s = statusFor(plant);
      r.svg.dataset.mood = s.mood;
      r.svg.style.setProperty('--droop', s.droop);
      r.pill.className = `mood-pill ${s.pill}`;
      r.pill.textContent = s.pillText;
      if (s.last) {
        const who = s.last.watered_by ? ` by ${s.last.watered_by}` : '';
        r.last.textContent = s.days <= 1 ? `Watered ${ago(s.days)}${who} 💧` : `Last watered ${ago(s.days)}${who}`;
        const due = new Date(startOfDay(s.last.watered_at).getTime() + s.every * DAY);
        r.next.textContent = s.left > 1 ? `Next drink around ${fmtDay(due)} (in ${s.left} days)`
          : s.left === 1 ? `Next drink tomorrow, ${fmtDay(due)}`
          : s.left === 0 ? 'Due for a drink today!'
          : `Was due ${ago(-s.left)}, on ${fmtDay(due)}`;
      } else {
        r.last.textContent = 'No waterings logged yet';
        r.next.textContent = 'Tap the button below whenever you give it a drink.';
      }
      const level = s.last ? Math.max(0, Math.min(1, s.left / s.every)) : 0;
      r.tank.style.width = `${level * 100}%`;
      r.tankLabel.textContent = `water left: ${Math.round(level * 100)}%`;
      renderName(plant, r);
      renderActions(plant, r);
      renderLog(plant, r);
    }
  }

  // ---------- the watering moment ----------
  function celebrate(plantId) {
    const c = cards.get(plantId);
    if (!c) return;
    const { stage, hearts } = c.r;
    stage.classList.remove('watering'); void stage.offsetWidth; stage.classList.add('watering');
    hearts.replaceChildren(...['💚', '💧', '✨', '💚', '🌿'].map((e, i) =>
      el('span', { class: 'heart', style: `left:${22 + i * 13}%; --d:${1.9 + i * .12}s; --r:${(i % 2 ? 1 : -1) * 15}deg` }, e)));
    setTimeout(() => { stage.classList.remove('watering'); hearts.replaceChildren(); }, 4200);
  }

  function water(plantId, when) {
    const plant = plants.get(plantId);
    const row = { id: crypto.randomUUID(), plant_id: plantId, watered_at: (when || new Date()).toISOString(), watered_by: state.me };
    waterings.push(row); sortW();
    if (!when) celebrate(plantId);
    // Let the can pour before the plant perks up.
    setTimeout(render, when ? 0 : 1500);
    save_(() => db.from('waterings').insert(row), () => { waterings = waterings.filter(w => w.id !== row.id); });
    toast(when ? `Logged a drink on ${fmtDay(when)} 💧` : `${plant.name} says thank you! 💚`,
      { label: 'Undo', fn: () => unwater(row, true) });
  }
  function unwater(row, quiet) {
    waterings = waterings.filter(w => w.id !== row.id); render();
    save_(() => db.from('waterings').delete().eq('id', row.id), () => { waterings.push(row); sortW(); });
    if (!quiet) toast(`Removed the ${fmtDay(row.watered_at)} watering`, { label: 'Undo', fn: () => {
      waterings.push(row); sortW(); render();
      save_(() => db.from('waterings').insert(row));
    } });
  }
  function setEvery(plant, delta) {
    const next = Math.max(1, Math.min(60, plant.water_every_days + delta));
    if (next === plant.water_every_days) return;
    const was = plant.water_every_days; plant.water_every_days = next; render();
    clearTimeout(plant._t); // wait for the tapping to stop before saving
    plant._t = setTimeout(() => save_(() => db.from('plants').update({ water_every_days: plant.water_every_days }).eq('id', plant.id),
      () => { plant.water_every_days = was; }), 600);
  }

  const sortW = () => waterings.sort((a, b) => b.watered_at.localeCompare(a.watered_at));
  async function save_(fn, rollback) {
    const { error } = await fn();
    if (error) { rollback?.(); render(); toast('Oops, that didn’t save. Try again?'); console.error(error); }
  }

  // ---------- data ----------
  async function refresh() {
    if (!started) return;
    const [p, w] = await Promise.all([
      db.from('plants').select('*'),
      db.from('waterings').select('*').order('watered_at', { ascending: false }).limit(200),
    ]);
    if (p.error) { console.error(p.error); return; }
    plants = new Map(p.data.map(x => [x.id, x]));
    waterings = w.data || [];
    render();
  }

  function start() {
    started = true;
    refresh();
    channel = db.channel('plants')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'plants' }, p => {
        if (p.eventType === 'DELETE') plants.delete(p.old.id); else plants.set(p.new.id, p.new);
        render();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'waterings' }, p => {
        if (p.eventType === 'DELETE') { waterings = waterings.filter(w => w.id !== p.old.id); render(); return; }
        const known = waterings.some(w => w.id === p.new.id);
        waterings = waterings.filter(w => w.id !== p.new.id); waterings.push(p.new); sortW();
        if (!known && p.eventType === 'INSERT' && p.new.watered_by !== state.me) {
          const name = plants.get(p.new.plant_id)?.name || 'the plant';
          toast(`${p.new.watered_by || 'Someone'} watered ${name} 💧`);
          if (daysBetween(p.new.watered_at, new Date()) === 0) { celebrate(p.new.plant_id); setTimeout(render, 1500); return; }
        }
        render();
      })
      .subscribe();
    // Moods change with the calendar, so re-check now and then.
    tick = setInterval(render, 10 * 60 * 1000);
  }
  function stop() {
    started = false;
    if (channel) { db.removeChannel(channel); channel = null; }
    clearInterval(tick);
    plants = new Map(); waterings = []; cards.clear();
    const v = document.getElementById('plantsView'); if (v) v.replaceChildren();
  }

  return { start, stop, refresh };
})();
