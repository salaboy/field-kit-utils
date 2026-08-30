/* Searchable OP-XY key-combination reference.
 * Renders the device, a search box + category filters, and a filterable list.
 * Clicking a row lights the combo up on the sticky device. */
(function () {
  OPXY.render('#device');

  const searchEl = document.getElementById('search');
  const catsEl = document.getElementById('cats');
  const resultsEl = document.getElementById('results');
  const caption = document.getElementById('combo-caption');
  const clearBtn = document.getElementById('clear-hl');

  // short chip labels for tokens (fall back to the device's own label)
  const CHIP = {
    shift: 'Shift', record: 'Rec', play: 'Play', stop: 'Stop',
    'oct-down': 'Oct −', 'oct-up': 'Oct +',
    projects: 'Projects', tempo: 'Tempo', sample: 'Sample', com: 'Com',
    bar: 'Bar', players: 'Players',
    instrument: 'Inst', aux: 'Aux', arrange: 'Arrange', mix: 'Mix',
    m1: 'M1', m2: 'M2', m3: 'M3', m4: 'M4',
    volume: 'Volume',
    enc1: 'Dark knob', enc2: 'Mid knob', enc3: 'Light knob', enc4: 'White knob',
    KEYS: 'Keyboard', STEPS: 'Step', KNOBS: 'Knob', TRACKS: 'Track', MODULES: 'Module',
    pulse: 'Pulse', hold: 'Hold', multiply: 'Multiply', velocity: 'Velocity',
    'ramp-up': 'Ramp up', 'ramp-down': 'Ramp down', random: 'Random',
    portamento: 'Portamento', bend: 'Bend', tonality: 'Tonality', jump: 'Jump',
    'skip-pl': 'Skip PL', 'skip-sc': 'Skip SC', 'skip-tr': 'Skip TR',
  };
  for (let i = 1; i <= 8; i++) CHIP['track' + i] = 'Track ' + i;
  for (let i = 1; i <= 9; i++) CHIP['k' + i] = 'Key ' + i;
  CHIP.k0 = 'Key 0';
  const chipText = t => CHIP[t] || t;

  const categories = [...new Set(COMBOS.map(c => c.category))];
  let activeCat = 'All';
  let activeItem = null;

  // ---- build the step chips for a combo ----
  function chipsHTML(steps) {
    return steps.map(chord =>
      '<span class="press">' +
        chord.map(t => `<span class="chip">${chipText(t)}</span>`).join('<i>+</i>') +
      '</span>'
    ).join('<b class="arrow">→</b>');
  }

  // ---- category filter buttons ----
  function buildCats() {
    const all = ['All', ...categories];
    catsEl.innerHTML = all.map(c =>
      `<button class="cat${c === activeCat ? ' on' : ''}" data-cat="${c}">${c}</button>`
    ).join('');
    catsEl.querySelectorAll('.cat').forEach(b =>
      b.addEventListener('click', () => { activeCat = b.dataset.cat; buildCats(); renderList(); }));
  }

  // ---- filtering ----
  function matches(c, q) {
    if (activeCat !== 'All' && c.category !== activeCat) return false;
    if (!q) return true;
    const hay = (c.action + ' ' + c.desc + ' ' + c.category + ' ' + (c.keywords || '')).toLowerCase();
    return q.split(/\s+/).every(term => hay.includes(term));
  }

  function renderList() {
    const q = searchEl.value.trim().toLowerCase();
    const list = COMBOS.filter(c => matches(c, q));
    if (!list.length) { resultsEl.innerHTML = '<p class="empty-msg">No matches. Try a different word.</p>'; return; }

    // group by category, in cheat-sheet order
    const byCat = {};
    list.forEach(c => (byCat[c.category] = byCat[c.category] || []).push(c));
    resultsEl.innerHTML = categories.filter(c => byCat[c]).map(cat => `
      <section class="cat-group">
        <h2>${cat}</h2>
        <div class="rows">
          ${byCat[cat].map(c => rowHTML(c)).join('')}
        </div>
      </section>`).join('');

    resultsEl.querySelectorAll('.row').forEach(row => {
      row.addEventListener('click', () => selectRow(row));
    });
  }

  function rowHTML(c) {
    const idx = COMBOS.indexOf(c);
    const note = c.note ? `<span class="note">${c.note}</span>` : '';
    const keys = c.steps.length ? chipsHTML(c.steps) : '<span class="chip none">—</span>';
    return `
      <button class="row" data-idx="${idx}">
        <span class="row-main">
          <span class="action">${c.action}</span>
          <span class="desc">${c.desc}</span>
        </span>
        <span class="row-keys">${keys}${note}</span>
      </button>`;
  }

  function selectRow(row) {
    if (activeItem) activeItem.classList.remove('active');
    activeItem = row;
    row.classList.add('active');
    const c = COMBOS[+row.dataset.idx];
    OPXY.clear();
    if (c.steps.length) {
      caption.textContent = OPXY.highlight(c.steps, { loop: true, dwell: 1000 });
      caption.classList.remove('empty');
    } else {
      caption.textContent = c.note || 'no on-panel keys';
      caption.classList.add('empty');
    }
    document.querySelector('.device-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  clearBtn.addEventListener('click', () => {
    OPXY.clear();
    if (activeItem) { activeItem.classList.remove('active'); activeItem = null; }
    caption.textContent = 'pick an action below';
    caption.classList.add('empty');
  });

  let t;
  searchEl.addEventListener('input', () => { clearTimeout(t); t = setTimeout(renderList, 80); });
  searchEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const first = resultsEl.querySelector('.row');
      if (first) { first.focus(); selectRow(first); }
    }
  });

  buildCats();
  renderList();
})();
