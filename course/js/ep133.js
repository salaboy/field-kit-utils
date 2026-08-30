/*
 * EP-133 K.O. II interactive layer. Uses the official TE device SVG
 * (window.EP133_SVG, viewBox 73 50 294 406) and overlays transparent hotspots
 * in the same coordinate system. EP133.highlight([ids]) glows controls;
 * EP133.groups drives the clickable control glossary.
 *
 * Controls per the guide's "buttons & combos": groups, pads, minus/plus, shift,
 * fader, X/Y knobs, timing, sample — plus the main transport & mode buttons.
 * Coordinates measured from the device SVG (grid overlay + screenshot-verified).
 */
const EP133 = (() => {
  const SVGNS = 'http://www.w3.org/2000/svg';
  // circle knob
  const K = (id, label, cx, cy, r) => ({ id, label, type: 'circle', cx, cy, r });
  // rect button centred at (cx,cy)
  const R = (id, label, cx, cy, w, h) => ({ id, label, type: 'rect', x: cx - w / 2, y: cy - h / 2, w, h, rx: 3 });

  // column x centres
  const XG = 130, X1 = 175, X2 = 215, X3 = 255, X4 = 298, X5 = 338, XL = 103;
  // pad row y centres
  const RY = [293, 333, 372, 412];

  const controls = [
    // ---- left column ----
    K('volume', 'Volume', XL, 272, 14),
    R('keys',  'Keys',  XL, 300, 30, 16),
    R('fader-btn', 'Fader (mode)', XL, 337, 30, 16),
    R('fader', 'Fader (slider)', XL, 384, 20, 46),
    R('shift', 'Shift', XL, 418, 30, 16),
    // ---- top mode buttons (dual-function) ----
    R('sound', 'Sound / Edit',  141, 270, 30, 30),
    R('main',  'Main / Commit',  181, 270, 30, 30),
    R('tempo', 'Tempo / Loop',   221, 270, 30, 30),
    // ---- group pads A-D ----
    R('ga', 'Group A', XG, RY[0], 27, 27),
    R('gb', 'Group B', XG, RY[1], 27, 27),
    R('gc', 'Group C', XG, RY[2], 27, 27),
    R('gd', 'Group D', XG, RY[3], 27, 27),
    // ---- numeric sample pads (with their edit params) ----
    R('p7', 'Pad 7 · Level',  X1, RY[0], 27, 27),
    R('p8', 'Pad 8 · Pitch',  X2, RY[0], 27, 27),
    R('p9', 'Pad 9 · Time',   X3, RY[0], 27, 27),
    R('p4', 'Pad 4 · LPF',    X1, RY[1], 27, 27),
    R('p5', 'Pad 5 · HPF',    X2, RY[1], 27, 27),
    R('p6', 'Pad 6 · →FX',    X3, RY[1], 27, 27),
    R('p1', 'Pad 1 · Attack', X1, RY[2], 27, 27),
    R('p2', 'Pad 2 · Release',X2, RY[2], 27, 27),
    R('p3', 'Pad 3 · Pan',    X3, RY[2], 27, 27),
    R('pdot', 'Pad · · Tune', X1, RY[3], 27, 27),
    R('p0', 'Pad 0 · Velocity', X2, RY[3], 27, 27),
    R('penter', 'Enter · Mod', X3, RY[3], 27, 27),
    // ---- X / Y knobs ----
    K('bpm', 'BPM / Gain (X knob)',        X4, 260, 17),
    K('metronome', 'Metronome / Swing (Y knob)', X5, 260, 17),
    // ---- right two columns (dual-function) ----
    R('sample', 'Sample / Chop',    X4, 300, 30, 30),
    R('timing', 'Timing correct',   X5, 300, 30, 30),
    R('fx',     'FX / Output',      X4, 337, 30, 30),
    R('erase',  'Erase / System',   X5, 337, 30, 30),
    R('minus',  'Minus (step −)',   X4, 377, 30, 30),
    R('plus',   'Plus (step +)',    X5, 377, 30, 30),
    R('record', 'Record',           X4, 415, 30, 30),
    R('play',   'Play / Stop',      X5, 415, 30, 30),
  ];

  const byId = {};
  controls.forEach(c => (byId[c.id] = c));

  const groups = [
    { title: 'Transport', ids: ['play', 'record', 'minus', 'plus'] },
    { title: 'Groups', ids: ['ga', 'gb', 'gc', 'gd'] },
    { title: 'Sample pads', ids: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'pdot', 'p0', 'penter'] },
    { title: 'Modes', ids: ['sound', 'main', 'tempo', 'keys', 'shift'] },
    { title: 'Knobs & fader', ids: ['bpm', 'metronome', 'volume', 'fader-btn', 'fader'] },
    { title: 'Functions', ids: ['sample', 'timing', 'fx', 'erase'] },
  ];

  let _root = null, _svg = null;

  function mk(c) {
    const n = document.createElementNS(SVGNS, c.type);
    if (c.type === 'circle') { n.setAttribute('cx', c.cx); n.setAttribute('cy', c.cy); n.setAttribute('r', c.r); }
    else { n.setAttribute('x', c.x); n.setAttribute('y', c.y); n.setAttribute('width', c.w); n.setAttribute('height', c.h); n.setAttribute('rx', c.rx); }
    n.setAttribute('class', 'hotspot');
    n.setAttribute('data-control', c.id);
    const t = document.createElementNS(SVGNS, 'title'); t.textContent = c.label; n.appendChild(t);
    return n;
  }

  function render(mount) {
    _root = typeof mount === 'string' ? document.querySelector(mount) : mount;
    _root.innerHTML = window.EP133_SVG;
    _svg = _root.querySelector('svg');
    _svg.setAttribute('class', 'ep133-svg');
    const layer = document.createElementNS(SVGNS, 'g');
    layer.setAttribute('class', 'ep133-hotspots');
    controls.forEach(c => layer.appendChild(mk(c)));
    _svg.appendChild(layer);
    return _svg;
  }

  function clear() { if (_svg) _svg.querySelectorAll('.hot').forEach(n => n.classList.remove('hot')); }
  function highlight(ids) {
    clear();
    (Array.isArray(ids) ? ids : [ids]).forEach(id => {
      const n = _svg && _svg.querySelector(`[data-control="${id}"]`);
      if (n) n.classList.add('hot');
    });
    return (Array.isArray(ids) ? ids : [ids]).map(id => (byId[id] ? byId[id].label : id)).join(' + ');
  }

  return { render, highlight, clear, groups, byId, controls };
})();
if (typeof module !== 'undefined') module.exports = EP133;
