/*
 * OP-XY interactive layer.
 *
 * Uses the official TE layout SVG (window.OPXY_SVG, viewBox 0 0 740 265) as the
 * base artwork and overlays transparent hotspots in the SAME coordinate system,
 * so a lesson can light up any control:
 *
 *   OPXY.highlight('shift')                 single key
 *   OPXY.highlight(['shift','track1'])       chord (held together)
 *   OPXY.highlight([['tempo'],['enc1']])     sequence (animated)
 *
 * The artwork itself is untouched — we only add glow rings on top.
 *
 * Geometry (measured from the SVG): a 17-column grid, columns at a 39.8 pitch
 * starting x=12.05, and four button rows below the top strip at y = 91.63,
 * 131.43, 171.24, 211.03. Row C's black keys sit in specific columns with
 * gaps, mirroring piano accidentals.
 */
const OPXY = (() => {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const X0 = 12.05, PITCH = 39.797, CELL = 39.8;
  const colX = c => X0 + (c - 1) * PITCH;           // left edge of column c (1-based)
  const ROW = { A: 91.63, B: 131.43, C: 171.24, D: 211.03 };

  // --- control coordinate model --------------------------------------------
  // grid buttons -> { id, col, row }; top-strip knobs -> { id, cx, cy, r }
  const grid = [];
  const push = (id, col, row) => grid.push({ id, col, row });

  // Row A: modes, modules, tracks, players
  ['instrument', 'aux', 'arrange', 'mix'].forEach((id, i) => push(id, i + 1, 'A'));
  ['m1', 'm2', 'm3', 'm4'].forEach((id, i) => push(id, i + 5, 'A'));
  for (let t = 1; t <= 8; t++) push('track' + t, 8 + t, 'A');
  push('players', 17, 'A');

  // Row B: 16 steps + bar
  for (let s = 1; s <= 16; s++) push('step' + s, s, 'B');
  push('bar', 17, 'B');

  // Row C: transport (square keycaps at cols 1-3)
  push('record', 1, 'C'); push('play', 2, 'C'); push('stop', 3, 'C');
  // The num keys (accidentals 1-0) are round buttons offset to piano positions
  // — centred on column *edges* (colX), not cells — grouped 3-2-3-2 with gaps.
  const BLACK_COLS = [5, 6, 7, 9, 10, 12, 13, 14, 16, 17];
  const BLACK_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  const NUM_CY = 191.08, NUM_R = 14;
  const numKeys = BLACK_COLS.map((c, i) =>
    ({ id: 'k' + BLACK_LABELS[i], cx: colX(c), cy: NUM_CY, r: NUM_R }));

  // Row D: octave / shift + 14 step components (= natural keys)
  push('oct-down', 1, 'D'); push('oct-up', 2, 'D'); push('shift', 3, 'D');
  const COMPS = ['pulse', 'hold', 'multiply', 'velocity', 'ramp-up', 'ramp-down',
    'random', 'portamento', 'bend', 'tonality', 'jump', 'skip-pl', 'skip-sc', 'skip-tr'];
  COMPS.forEach((id, i) => push(id, i + 4, 'D'));

  // round-button hotspots (measured circle centres in the SVG): top-strip
  // knobs + the offset num keys
  const knobs = [
    { id: 'volume',   cx: 111.5, cy: 31.9, r: 15 },
    { id: 'projects', cx: 111.5, cy: 72.0, r: 12.5 },
    { id: 'tempo',    cx: 151.3, cy: 72.0, r: 12.5 },
    { id: 'enc1',     cx: 370.1, cy: 51.8, r: 22 },
    { id: 'enc2',     cx: 449.7, cy: 51.8, r: 22 },
    { id: 'enc3',     cx: 529.3, cy: 51.8, r: 22 },
    { id: 'enc4',     cx: 608.8, cy: 51.8, r: 22 },
    { id: 'sample',   cx: 668.5, cy: 31.9, r: 12.5 },
    { id: 'com',      cx: 668.5, cy: 72.0, r: 12.5 },
    ...numKeys,
  ];

  // zone hotspots (rects) for "play a note"-style actions with no single key
  const zones = [
    // the playable keyboard = note keys across rows C & D, cols 4-17
    { id: 'keyboard', x: colX(4) + 1.5, y: ROW.C + 1.5,
      w: (colX(17) + CELL) - colX(4) - 3, h: (ROW.D + CELL) - ROW.C - 3, rx: 10 },
  ];

  // --- friendly names for captions -----------------------------------------
  const NAMES = {
    instrument: 'Instrument', aux: 'Auxiliary', arrange: 'Arrange', mix: 'Mix',
    m1: 'Module 1', m2: 'Module 2', m3: 'Module 3', m4: 'Module 4',
    track1: 'Track 1', track2: 'Track 2', track3: 'Track 3', track4: 'Track 4',
    track5: 'Track 5', track6: 'Track 6', track7: 'Track 7', track8: 'Track 8',
    players: 'Players', bar: 'Bar',
    record: 'Record', play: 'Play', stop: 'Stop',
    'oct-down': 'Octave −', 'oct-up': 'Octave +', shift: 'Shift',
    volume: 'Volume', projects: 'Projects', tempo: 'Tempo',
    sample: 'Sample', com: 'Com',
    enc1: 'Encoder (dark grey)', enc2: 'Encoder (mid grey)',
    enc3: 'Encoder (light grey)', enc4: 'Encoder (white)',
    pulse: 'Pulse', hold: 'Hold', multiply: 'Multiply', velocity: 'Velocity',
    'ramp-up': 'Ramp up', 'ramp-down': 'Ramp down', random: 'Random',
    portamento: 'Portamento', bend: 'Bend', tonality: 'Tonality', jump: 'Jump',
    'skip-pl': 'Skip parameter lock', 'skip-sc': 'Skip step component',
    'skip-tr': 'Skip trigger',
  };
  for (let s = 1; s <= 16; s++) NAMES['step' + s] = 'Step ' + s;
  BLACK_LABELS.forEach(l => (NAMES['k' + l] = 'Black key ' + l));
  NAMES.keyboard = 'a keyboard key';
  function nameOf(id) { return NAMES[id] || id; }

  // group tokens used by the reference data expand into real control ids
  const GROUPS = {
    STEPS: Array.from({ length: 16 }, (_, i) => 'step' + (i + 1)),
    KNOBS: ['enc1', 'enc2', 'enc3', 'enc4'],
    KEYS: ['keyboard'],
    TRACKS: ['track1', 'track2', 'track3', 'track4', 'track5', 'track6', 'track7', 'track8'],
    MODULES: ['m1', 'm2', 'm3', 'm4'],
  };
  const GROUP_LABEL = {
    STEPS: 'a step', KNOBS: 'a knob', KEYS: 'a keyboard key',
    TRACKS: 'a track (1–8)', MODULES: 'a module (M1–M4)',
  };
  function expand(tokens) { return tokens.flatMap(t => GROUPS[t] || [t]); }
  function labelOf(t) { return GROUP_LABEL[t] || nameOf(t); }

  // --- rendering ------------------------------------------------------------
  let _root = null, _svg = null, _timer = null, _stepIdx = 0;

  function mkHotspot(tag, attrs, id) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    n.setAttribute('class', 'hotspot');
    n.setAttribute('data-control', id);
    n.setAttribute('tabindex', '0');
    const t = document.createElementNS(SVGNS, 'title');
    t.textContent = nameOf(id);
    n.appendChild(t);
    return n;
  }

  function render(mount) {
    _root = typeof mount === 'string' ? document.querySelector(mount) : mount;
    _root.innerHTML = window.OPXY_SVG;
    _svg = _root.querySelector('svg');
    _svg.setAttribute('class', 'opxy-svg');
    _svg.removeAttribute('width');
    _svg.removeAttribute('height');

    // Give the flat line-art depth so it reads as a solid, layered black device
    // instead of a floating wireframe: keycaps get a subtle fill, and a copy of
    // the case (largest stroked shape) is inserted BEHIND everything as the body.
    try {
      const sPaths = Array.from(_svg.querySelectorAll('.s'));
      let caseEl = null, maxA = 0;
      sPaths.forEach(p => { const b = p.getBBox(); const a = b.width * b.height; if (a > maxA) { maxA = a; caseEl = p; } });
      sPaths.forEach(p => { if (p !== caseEl) p.style.fill = '#202024'; }); // keycaps
      if (caseEl) {
        caseEl.style.fill = 'none';               // keep its outline, don't cover keys
        const bg = caseEl.cloneNode(false);       // solid body behind everything
        bg.style.fill = '#16161a'; bg.style.stroke = 'none'; bg.removeAttribute('class');
        _svg.insertBefore(bg, _svg.firstChild);
      }
    } catch (e) { /* getBBox unavailable — falls back to outline look */ }

    const layer = document.createElementNS(SVGNS, 'g');
    layer.setAttribute('class', 'opxy-hotspots');

    // grid buttons: rounded-rect over the keycap (inset slightly for a gap)
    grid.forEach(g => {
      const x = colX(g.col) + 1.5, y = ROW[g.row] + 1.5;
      layer.appendChild(mkHotspot('rect',
        { x, y, width: CELL - 3, height: CELL - 3, rx: 6 }, g.id));
    });
    // top-strip round controls + offset num keys
    knobs.forEach(k => {
      layer.appendChild(mkHotspot('circle', { cx: k.cx, cy: k.cy, r: k.r }, k.id));
    });
    // zone hotspots (behind the others so individual keys still hover)
    zones.forEach(z => {
      const n = mkHotspot('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: z.rx }, z.id);
      n.setAttribute('class', 'hotspot zone');
      layer.insertBefore(n, layer.firstChild);
    });

    _svg.appendChild(layer);
    return _svg;
  }

  // --- highlight API --------------------------------------------------------
  function cssEsc(s) {
    const C = typeof window !== 'undefined' && window.CSS;
    return (C && C.escape) ? C.escape(s) : String(s).replace(/([^\w-])/g, '\\$1');
  }
  function nodeFor(id) { return _svg && _svg.querySelector(`[data-control="${cssEsc(id)}"]`); }
  function clearPaint() {
    if (!_svg) return;
    _svg.querySelectorAll('.hot, .hot-2, .hot-3')
      .forEach(n => n.classList.remove('hot', 'hot-2', 'hot-3'));
  }
  function clear() { clearPaint(); if (_timer) { clearInterval(_timer); _timer = null; } }

  function normalize(spec) {
    if (typeof spec === 'string') return [[spec]];
    if (Array.isArray(spec) && spec.every(x => typeof x === 'string')) return [spec];
    return spec.map(s => (typeof s === 'string' ? [s] : s));
  }
  function paintStep(tokens) {
    clearPaint();
    // colour by the token's position in the chord, but expanded groups share it
    tokens.forEach((tok, i) => {
      const cls = i === 0 ? 'hot' : i === 1 ? 'hot-2' : 'hot-3';
      expand([tok]).forEach(id => { const n = nodeFor(id); if (n) n.classList.add(cls); });
    });
  }
  function highlight(spec, opts = {}) {
    if (!_svg) return '';
    const steps = normalize(spec);
    if (_timer) { clearInterval(_timer); _timer = null; }
    if (steps.length <= 1) {
      paintStep(steps[0] || []);
    } else {
      _stepIdx = 0;
      const dwell = opts.dwell || 950;
      const tick = () => {
        paintStep(steps[_stepIdx % steps.length]);
        _stepIdx++;
        if (!opts.loop && _stepIdx >= steps.length) { clearInterval(_timer); _timer = null; }
      };
      tick();
      _timer = setInterval(tick, dwell);
    }
    return describe(steps);
  }
  function describe(spec) {
    return normalize(spec).map(ch => ch.map(labelOf).join(' + ')).join('  →  ');
  }

  return { render, highlight, clear, describe, nameOf, labelOf,
    model: { grid, knobs, zones, colX, ROW } };
})();

if (typeof module !== 'undefined') module.exports = OPXY;
