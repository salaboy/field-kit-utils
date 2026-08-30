/*
 * OP-1 interactive layer. Uses the official TE OP-1 layout SVG (window.OP1_SVG,
 * viewBox 0 0 828.3 308.3) as the base artwork and overlays transparent hotspots
 * in the same coordinate system. OP1.highlight([ids]) glows controls;
 * OP1.groups drives the clickable control glossary.
 *
 * Coordinates measured from the SVG (left cluster is exact from element bboxes;
 * encoders / keyboard read off a coordinate-grid overlay and screenshot-verified).
 */
const OP1 = (() => {
  const SVGNS = 'http://www.w3.org/2000/svg';

  // control model: circles for round keys/knobs, rects for key zones
  const C = (id, label, cx, cy, r) => ({ id, label, type: 'circle', cx, cy, r });
  const Z = (id, label, x, y, w, h) => ({ id, label, type: 'rect', x, y, w, h, rx: 8 });

  const controls = [
    // encoders (top)
    C('enc-blue',   'Blue encoder',   415, 62, 30),
    C('enc-green',  'Green (ochre) encoder', 505, 62, 30),
    C('enc-white',  'White (grey) encoder',  595, 62, 30),
    C('enc-orange', 'Orange encoder', 683, 62, 30),
    // top utilities
    C('volume', 'Volume',                       128, 52, 22),
    C('help',   'Help',                          137, 90, 16),
    C('tempo',  'Tempo / metronome',            175, 90, 16),
    C('mic',    'Microphone / input source',    743, 48, 20),
    C('com',    'Com',                          746, 87, 20),
    // main mode keys
    C('synth', 'Synth engines',  44,  131, 19),
    C('drum',  'Drum synth',     88,  131, 19),
    C('tape',  'Tape',           132, 131, 19),
    C('mixer', 'Mixer',          176, 131, 19),
    // The mode row is a uniform 44-unit grid from x=44 (exact centres from
    // getBBox on the numeral glyphs). modes 44/88/132/176, T1-4, keys 1-8, seq.
    C('t1', 'Track 1 (T1)', 220, 131, 18),
    C('t2', 'Track 2 (T2)', 264, 131, 18),
    C('t3', 'Track 3 (T3)', 308, 131, 18),
    C('t4', 'Track 4 (T4)', 352, 131, 18),
    // numbered keys 1-8 (preset / IN,OUT,loop,brake,reverse,chop,M1,M2)
    C('key1', '1 · IN',      396, 131, 18),
    C('key2', '2 · OUT',     440, 131, 18),
    C('key3', '3 · Loop',    484, 131, 18),
    C('key4', '4 · Brake',   528, 131, 18),
    C('key5', '5 · Reverse', 572, 131, 18),
    C('key6', '6 · Chop',    616, 131, 18),
    C('key7', '7 · M1',      660, 131, 18),
    C('key8', '8 · M2',      704, 131, 18),
    C('seq',  'Sequencer',   748, 131, 16),
    // edit / clipboard keys
    C('lift',  'Lift',            44,  175, 20),
    C('drop',  'Drop',            88,  175, 20),
    C('split', 'Split / Join',    132, 175, 20),
    // transport
    C('rec',   'Record',           44,  219, 20),
    C('play',  'Play',             88,  219, 20),
    C('stop',  'Stop',             132, 219, 20),
    C('prev',  'Rewind / Left',    44,  263, 20),
    C('next',  'Forward / Right',  88,  263, 20),
    C('shift', 'Shift',            132, 263, 20),
    // keyboard zones
    Z('blackkeys', 'Black keys', 166, 154, 595, 43),
    Z('whitekeys', 'White keys', 184, 200, 628, 92),
  ];

  const byId = {};
  controls.forEach(c => (byId[c.id] = c));

  const groups = [
    { title: 'Encoders', ids: ['enc-blue', 'enc-green', 'enc-white', 'enc-orange'] },
    { title: 'Main modes', ids: ['synth', 'drum', 'tape', 'mixer'] },
    { title: 'Track buttons', ids: ['t1', 't2', 't3', 't4'] },
    { title: 'Number keys', ids: ['key1', 'key2', 'key3', 'key4', 'key5', 'key6', 'key7', 'key8'] },
    { title: 'Edit', ids: ['lift', 'drop', 'split'] },
    { title: 'Transport', ids: ['rec', 'play', 'stop', 'prev', 'next', 'shift'] },
    { title: 'Keyboard', ids: ['blackkeys', 'whitekeys'] },
    { title: 'Sequencer & utility', ids: ['seq', 'volume', 'help', 'tempo', 'mic', 'com'] },
  ];

  let _root = null, _svg = null;

  function mk(c) {
    const n = document.createElementNS(SVGNS, c.type);
    if (c.type === 'circle') { n.setAttribute('cx', c.cx); n.setAttribute('cy', c.cy); n.setAttribute('r', c.r); }
    else { n.setAttribute('x', c.x); n.setAttribute('y', c.y); n.setAttribute('width', c.w); n.setAttribute('height', c.h); n.setAttribute('rx', c.rx); }
    n.setAttribute('class', 'hotspot' + (c.type === 'rect' ? ' zone' : ''));
    n.setAttribute('data-control', c.id);
    const t = document.createElementNS(SVGNS, 'title'); t.textContent = c.label; n.appendChild(t);
    return n;
  }

  function render(mount) {
    _root = typeof mount === 'string' ? document.querySelector(mount) : mount;
    _root.innerHTML = window.OP1_SVG;
    _svg = _root.querySelector('svg');
    _svg.setAttribute('class', 'op1-svg');
    _svg.removeAttribute('width'); _svg.removeAttribute('height');
    const layer = document.createElementNS(SVGNS, 'g');
    layer.setAttribute('class', 'op1-hotspots');
    // zones first (behind), then circles
    controls.filter(c => c.type === 'rect').forEach(c => layer.appendChild(mk(c)));
    controls.filter(c => c.type === 'circle').forEach(c => layer.appendChild(mk(c)));
    _svg.appendChild(layer);
    return _svg;
  }

  function clear() {
    if (_svg) _svg.querySelectorAll('.hot').forEach(n => n.classList.remove('hot'));
  }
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

if (typeof module !== 'undefined') module.exports = OP1;
