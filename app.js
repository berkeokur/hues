(() => {
  const C = Color;
  const MIN = 2, MAX = 10;
  const $ = (s, el = document) => el.querySelector(s);
  const paletteEl = $('#palette');
  const modalRoot = $('#modal-root');

  // ---------- state & history ----------
  let state = { colors: [], locked: [] };
  const past = [], future = [];
  const clone = s => ({ colors: [...s.colors], locked: [...s.locked] });

  function commit(next, { record = true } = {}) {
    if (record) { past.push(clone(state)); if (past.length > 200) past.shift(); future.length = 0; }
    state = clone(next);
    render();
    syncUrl();
  }
  function undo() { if (!past.length) return toast('Nothing to undo'); future.push(clone(state)); state = past.pop(); render(); syncUrl(); }
  function redo() { if (!future.length) return toast('Nothing to redo'); past.push(clone(state)); state = future.pop(); render(); syncUrl(); }

  function syncUrl() {
    const hash = '#' + state.colors.join('-');
    if (location.hash !== hash) history.replaceState(null, '', hash);
    document.title = state.colors.map(c => c.toUpperCase()).join(' · ') + ' — Hues';
  }
  function fromUrl() {
    const parts = location.hash.replace(/^#\/?/, '').split('-').map(C.normHex);
    return parts.length >= MIN && parts.length <= MAX && parts.every(Boolean) ? parts : null;
  }

  // ---------- settings (persisted) ----------
  const settings = Object.assign({ info: 'name', isolate: false, zen: false, method: 'auto' },
    JSON.parse(localStorage.getItem('hues.settings') || '{}'));
  function saveSettings() { localStorage.setItem('hues.settings', JSON.stringify(settings)); applySettings(); }
  function applySettings() {
    document.body.classList.toggle('isolate', settings.isolate);
    document.body.classList.toggle('zen', settings.zen);
  }

  // ---------- palette history (every palette shown) ----------
  const loadHistory = () => JSON.parse(localStorage.getItem('hues.history') || '[]');
  function recordHistory() {
    const h = loadHistory(), key = state.colors.join('-');
    if (h[0] === key) return;
    h.unshift(key);
    localStorage.setItem('hues.history', JSON.stringify(h.slice(0, 200)));
  }

  function generate() {
    if (state.locked.every(Boolean)) return toast('All colors are locked');
    commit({ colors: C.generate(state.colors, state.locked, settings.method), locked: state.locked });
    recordHistory();
  }

  function secondaryInfo(hex) {
    const rgb = C.hexToRgb(hex), r = a => a.map(Math.round);
    switch (settings.info) {
      case 'rgb': return 'RGB ' + rgb.join(', ');
      case 'hsb': { const [h, s, b] = r(C.rgbToHsb(...rgb)); return `HSB ${h}, ${s}, ${b}`; }
      case 'hsl': { const [h, s, l] = r(C.rgbToHsl(...rgb)); return `HSL ${h}, ${s}, ${l}`; }
      case 'cmyk': return 'CMYK ' + r(C.rgbToCmyk(...rgb)).join(', ');
      case 'lab': return 'LAB ' + r(C.rgbToLab(...rgb)).join(', ');
      case 'none': return '';
      default: return C.name(hex);
    }
  }

  // ---------- icons ----------
  const I = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
    shades: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h16M4 14h16"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 12 5a5.5 5.5 0 0 0-10 3.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
    drag: '<path d="M8 12h.01M16 12h.01M12 12h.01" stroke-width="3"/><path d="M5 12l-2 0M21 12l-2 0" /><path d="m5 9-3 3 3 3M19 9l3 3-3 3"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24">${I[n]}</svg>`;

  // ---------- render ----------
  let showContrast = new Set();
  let openShades = -1;
  let dragging = -1;

  function columnHTML(hex, i) {
    const locked = state.locked[i];
    const n = state.colors.length;
    const ratioW = C.contrast(hex, 'ffffff').toFixed(2), ratioB = C.contrast(hex, '000000').toFixed(2);
    const grade = r => r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA Large' : 'Fail';
    return `
      <div class="col-tools">
        ${n > MIN ? `<button class="ct" data-act="remove" title="Remove color">${icon('x')}</button>` : ''}
        <button class="ct" data-act="contrast" title="Check contrast">${icon('contrast')}</button>
        <button class="ct" data-act="shades" title="View shades">${icon('shades')}</button>
        <button class="ct" data-act="fav" title="Save color">${icon('heart')}</button>
        <button class="ct drag" data-act="drag" title="Drag">${icon('drag')}</button>
        <button class="ct" data-act="copy" title="Copy HEX">${icon('copy')}</button>
        <button class="ct" data-act="info" title="View color info">${icon('info')}</button>
        <button class="ct lock ${locked ? 'on' : ''}" data-act="lock" title="${locked ? 'Unlock' : 'Lock'} color">${icon(locked ? 'lock' : 'unlock')}</button>
      </div>
      <div class="col-label">
        <button class="hex" data-act="edit" title="Change color">${hex.toUpperCase()}</button>
        <div class="cname">${secondaryInfo(hex)}</div>
        ${showContrast.has(i) ? `<div class="contrast-info">
          <span class="chip" style="color:#fff">Aa ${ratioW} <b>${grade(ratioW)}</b></span>
          <span class="chip" style="color:#000">Aa ${ratioB} <b>${grade(ratioB)}</b></span></div>` : ''}
      </div>
      ${openShades === i ? `<div class="shades-panel">${C.shades(hex).map(s =>
        `<button class="shade ${s === hex ? 'current' : ''}" data-shade="${s}" style="background:#${s};color:#${C.textOn(s)}"><span>${s.toUpperCase()}</span></button>`).join('')}</div>` : ''}
      ${i < n - 1 && n < MAX ? `<button class="add" data-act="add" title="Add color">${icon('plus')}</button>` : ''}`;
  }

  function render() {
    paletteEl.innerHTML = '';
    state.colors.forEach((hex, i) => {
      const col = document.createElement('section');
      col.className = 'col' + (state.locked[i] ? ' is-locked' : '') + (dragging === i ? ' dragging' : '') + (openShades === i ? ' shades-open' : '');
      col.dataset.i = i;
      col.style.background = '#' + hex;
      col.style.color = '#' + C.textOn(hex);
      col.innerHTML = columnHTML(hex, i);
      paletteEl.appendChild(col);
    });
  }

  // ---------- column actions ----------
  paletteEl.addEventListener('click', e => {
    const shade = e.target.closest('[data-shade]');
    const col = e.target.closest('.col');
    if (!col) return;
    const i = +col.dataset.i;
    if (shade) {
      const colors = [...state.colors]; colors[i] = shade.dataset.shade; openShades = -1;
      return commit({ colors, locked: state.locked });
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) { if (openShades === i) { openShades = -1; render(); } return; }
    const act = btn.dataset.act;
    const { colors, locked } = clone(state);
    switch (act) {
      case 'remove':
        colors.splice(i, 1); locked.splice(i, 1); openShades = -1; showContrast.clear();
        return commit({ colors, locked });
      case 'add': {
        colors.splice(i + 1, 0, C.mix(colors[i], colors[i + 1])); locked.splice(i + 1, 0, false); openShades = -1; showContrast.clear();
        return commit({ colors, locked });
      }
      case 'lock': locked[i] = !locked[i]; return commit({ colors, locked });
      case 'contrast': showContrast.has(i) ? showContrast.delete(i) : showContrast.add(i); return render();
      case 'shades': openShades = openShades === i ? -1 : i; return render();
      case 'copy': return copy(colors[i].toUpperCase(), `Color #${colors[i].toUpperCase()} copied to clipboard`);
      case 'fav': {
        const favs = JSON.parse(localStorage.getItem('hues.colors') || '[]');
        if (!favs.includes(colors[i])) favs.unshift(colors[i]);
        localStorage.setItem('hues.colors', JSON.stringify(favs.slice(0, 100)));
        return toast(`Color #${colors[i].toUpperCase()} saved`);
      }
      case 'info': return infoModal(i);
      case 'edit': return editPopover(i, btn);
    }
  });

  // ---------- drag to reorder ----------
  paletteEl.addEventListener('pointerdown', e => {
    const handle = e.target.closest('[data-act="drag"]');
    if (!handle) return;
    e.preventDefault();
    dragging = +handle.closest('.col').dataset.i;
    openShades = -1;
    const before = clone(state);
    render();
    document.body.classList.add('is-dragging');
    const vertical = () => getComputedStyle(paletteEl).flexDirection === 'column';
    const move = ev => {
      const cols = [...paletteEl.children];
      const pos = vertical() ? ev.clientY : ev.clientX;
      let target = cols.findIndex(c => { const r = c.getBoundingClientRect(); return vertical() ? pos < r.bottom : pos < r.right; });
      if (target < 0) target = cols.length - 1;
      if (target !== dragging) {
        const { colors, locked } = state;
        const [c] = colors.splice(dragging, 1); colors.splice(target, 0, c);
        const [l] = locked.splice(dragging, 1); locked.splice(target, 0, l);
        dragging = target; showContrast.clear(); render();
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      dragging = -1; document.body.classList.remove('is-dragging');
      if (before.colors.join() !== state.colors.join()) { past.push(before); future.length = 0; }
      render(); syncUrl();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
  });

  // ---------- popover: change color ----------
  function editPopover(i, anchor) {
    closeModal();
    const hex = state.colors[i];
    const [h, s, l] = C.hexToHsl(hex).map(Math.round);
    const pop = document.createElement('div');
    pop.className = 'popover';
    pop.innerHTML = `
      <div class="pop-swatch" style="background:#${hex}"></div>
      <label class="field"><span>HEX</span><input class="hex-in" maxlength="7" value="${hex.toUpperCase()}" spellcheck="false"></label>
      <label class="slider"><span>Hue <em>${h}</em></span><input type="range" data-k="h" min="0" max="359" value="${h}"></label>
      <label class="slider"><span>Saturation <em>${s}</em></span><input type="range" data-k="s" min="0" max="100" value="${s}"></label>
      <label class="slider"><span>Lightness <em>${l}</em></span><input type="range" data-k="l" min="0" max="100" value="${l}"></label>
      <label class="field"><span>Picker</span><input type="color" class="native" value="#${hex}"></label>`;
    const before = clone(state);
    let hsl = { h, s, l };
    const backdrop = document.createElement('div');
    backdrop.className = 'pop-backdrop';
    modalRoot.append(backdrop, pop);
    const r = anchor.getBoundingClientRect();
    const pw = 260;
    pop.style.left = Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)) + 'px';
    pop.style.top = Math.max(8, r.top - pop.offsetHeight - 12) + 'px';

    const apply = (newHex, from) => {
      newHex = C.normHex(newHex); if (!newHex) return;
      state.colors[i] = newHex;
      $('.pop-swatch', pop).style.background = '#' + newHex;
      if (from !== 'hex') $('.hex-in', pop).value = newHex.toUpperCase();
      if (from !== 'native') $('.native', pop).value = '#' + newHex;
      if (from !== 'slider') {
        const [nh, ns, nl] = C.hexToHsl(newHex).map(Math.round); hsl = { h: nh, s: ns, l: nl };
        pop.querySelectorAll('input[type=range]').forEach(inp => { inp.value = hsl[inp.dataset.k]; inp.previousElementSibling.querySelector('em').textContent = hsl[inp.dataset.k]; });
      }
      const col = paletteEl.children[i];
      col.style.background = '#' + newHex; col.style.color = '#' + C.textOn(newHex);
      $('.hex', col).textContent = newHex.toUpperCase(); $(".cname", col).textContent = secondaryInfo(newHex);
    };
    $('.hex-in', pop).addEventListener('input', e => apply(e.target.value, 'hex'));
    $('.native', pop).addEventListener('input', e => apply(e.target.value, 'native'));
    pop.querySelectorAll('input[type=range]').forEach(inp => inp.addEventListener('input', () => {
      hsl[inp.dataset.k] = +inp.value; inp.previousElementSibling.querySelector('em').textContent = inp.value;
      apply(C.hslToHex(hsl.h, hsl.s, hsl.l), 'slider');
    }));
    const finish = () => {
      pop.remove(); backdrop.remove(); currentClose = null;
      if (before.colors.join() !== state.colors.join()) { past.push(before); future.length = 0; }
      render(); syncUrl();
    };
    backdrop.addEventListener('click', finish);
    $('.hex-in', pop).addEventListener('keydown', e => { if (e.key === 'Enter') finish(); });
    currentClose = finish;
    $('.hex-in', pop).select();
  }

  // ---------- modals ----------
  let currentClose = null;
  function closeModal() { if (currentClose) currentClose(); }
  function modal(title, bodyHTML, { wide = false, onClose } = {}) {
    closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-label="${title}">
      <header><h2>${title}</h2><button class="close" title="Close">${icon('x')}</button></header>
      <div class="modal-body">${bodyHTML}</div></div>`;
    modalRoot.appendChild(wrap);
    const close = () => { wrap.remove(); currentClose = null; onClose && onClose(); };
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('.close')) close(); });
    currentClose = close;
    return wrap;
  }

  function infoModal(i) {
    const hex = state.colors[i], rgb = C.hexToRgb(hex);
    const f = a => a.map(v => Math.round(v)).join(', ');
    const rows = [
      ['HEX', hex.toUpperCase()],
      ['RGB', f(rgb)],
      ['HSL', (([h, s, l]) => `${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%`)(C.rgbToHsl(...rgb))],
      ['HSB', (([h, s, b]) => `${Math.round(h)}, ${Math.round(s)}%, ${Math.round(b)}%`)(C.rgbToHsb(...rgb))],
      ['CMYK', f(C.rgbToCmyk(...rgb))],
      ['LAB', f(C.rgbToLab(...rgb))],
      ['Luminance', (C.luminance(hex) * 100).toFixed(1) + '%'],
      ['Contrast vs white', C.contrast(hex, 'ffffff').toFixed(2) + ' : 1'],
      ['Contrast vs black', C.contrast(hex, '000000').toFixed(2) + ' : 1'],
    ];
    const w = modal(C.name(hex), `
      <div class="info-swatch" style="background:#${hex};color:#${C.textOn(hex)}">#${hex.toUpperCase()}</div>
      <table class="info">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td><td><button class="mini" data-copy="${v}">${icon('copy')}</button></td></tr>`).join('')}</table>
      <h3>Shades</h3><div class="strip">${C.shades(hex, 11).map(s => `<span style="background:#${s}" title="#${s.toUpperCase()}" data-copy="${s.toUpperCase()}"></span>`).join('')}</div>`);
    wireCopy(w);
  }

  function viewModal() {
    const w = modal('Quick view', `<div class="quick">${state.colors.map(h => `
      <div class="q" data-copy="${h.toUpperCase()}"><div class="q-sw" style="background:#${h}"></div>
      <b>#${h.toUpperCase()}</b><span>${C.name(h)}</span><small>rgb(${C.hexToRgb(h).join(', ')})</small></div>`).join('')}</div>`, { wide: true });
    wireCopy(w);
  }

  function slug(n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function exportFormats() {
    const cs = state.colors, named = cs.map(h => [slug(C.name(h)), h]);
    const uniq = {}; named.forEach(p => { uniq[p[0]] = (uniq[p[0]] || 0) + 1; if (uniq[p[0]] > 1) p[0] += '-' + uniq[p[0]]; });
    return {
      URL: location.href,
      CSS: ':root {\n' + named.map(([n, h]) => `  --${n}: #${h};`).join('\n') + '\n}',
      SCSS: named.map(([n, h]) => `$${n}: #${h};`).join('\n'),
      Tailwind: 'colors: {\n' + named.map(([n, h]) => `  '${n}': '#${h}',`).join('\n') + '\n}',
      JSON: JSON.stringify(Object.fromEntries(named.map(([n, h]) => [n, '#' + h])), null, 2),
      Array: JSON.stringify(cs.map(h => '#' + h)),
      SVG: svgPalette(),
    };
  }
  function svgPalette() {
    const w = 200, h = 300;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * state.colors.length}" height="${h}">\n` +
      state.colors.map((c, i) => `  <rect x="${i * w}" y="0" width="${w}" height="${h}" fill="#${c}"/>\n  <text x="${i * w + w / 2}" y="${h - 30}" fill="#${C.textOn(c)}" font-family="sans-serif" font-size="20" font-weight="600" text-anchor="middle">${c.toUpperCase()}</text>`).join('\n') + '\n</svg>';
  }
  function exportModal() {
    const fm = exportFormats();
    const keys = Object.keys(fm);
    const w = modal('Export palette', `
      <div class="export-preview">${state.colors.map(h => `<span style="background:#${h}"></span>`).join('')}</div>
      <div class="tabs">${keys.map((k, i) => `<button class="tab ${i ? '' : 'on'}" data-k="${k}">${k}</button>`).join('')}</div>
      <pre class="code"></pre>
      <div class="row-actions">
        <button class="btn" data-x="copy">Copy</button>
        <button class="btn ghost" data-x="png">Download PNG</button>
        <button class="btn ghost" data-x="svg">Download SVG</button>
        <button class="btn ghost" data-x="txt">Download file</button>
      </div>`, { wide: true });
    let cur = 'URL';
    const show = k => { cur = k; $('.code', w).textContent = fm[k]; w.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.k === k)); };
    show(cur);
    w.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => show(t.dataset.k)));
    w.addEventListener('click', e => {
      const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
      if (x === 'copy') copy(fm[cur], `${cur} copied to clipboard`);
      if (x === 'svg') download(new Blob([fm.SVG], { type: 'image/svg+xml' }), 'palette.svg');
      if (x === 'png') pngBlob().then(b => download(b, 'palette.png'));
      if (x === 'txt') {
        const ext = { URL: 'txt', CSS: 'css', SCSS: 'scss', Tailwind: 'js', JSON: 'json', Array: 'json', SVG: 'svg' }[cur];
        download(new Blob([fm[cur]], { type: 'text/plain' }), 'palette.' + ext);
      }
    });
  }
  function pngBlob() {
    const cw = 400, ch = 600, cv = document.createElement('canvas');
    cv.width = cw * state.colors.length; cv.height = ch;
    const g = cv.getContext('2d');
    state.colors.forEach((c, i) => {
      g.fillStyle = '#' + c; g.fillRect(i * cw, 0, cw, ch);
      g.fillStyle = '#' + C.textOn(c); g.textAlign = 'center';
      g.font = '600 40px system-ui, sans-serif'; g.fillText(c.toUpperCase(), i * cw + cw / 2, ch - 80);
      g.font = '24px system-ui, sans-serif'; g.globalAlpha = 0.7; g.fillText(C.name(c), i * cw + cw / 2, ch - 40); g.globalAlpha = 1;
    });
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function adjustModal() {
    const base = clone(state);
    const v = { hue: 0, sat: 0, bri: 0, temp: 0 };
    let applied = false;
    const apply = () => {
      state.colors = base.colors.map((hex, i) => {
        if (base.locked[i]) return hex;
        let [h, s, l] = C.hexToHsl(hex);
        h += v.hue; s = C.clamp(s + v.sat, 0, 100); l = C.clamp(l + v.bri / 2, 0, 100);
        let [r, g, b] = C.hslToRgb(h, s, l);
        r += v.temp * 0.4; b -= v.temp * 0.4;
        return C.rgbToHex(r, g, b);
      });
      render();
    };
    const w = modal('Adjust palette', `
      <p class="muted">Locked colors are left unchanged.</p>
      ${[['hue', 'Hue', -180, 180], ['sat', 'Saturation', -100, 100], ['bri', 'Brightness', -100, 100], ['temp', 'Temperature', -100, 100]].map(([k, label, mn, mx]) =>
        `<label class="slider"><span>${label} <em>0</em></span><input type="range" data-k="${k}" min="${mn}" max="${mx}" value="0"></label>`).join('')}
      <div class="row-actions"><button class="btn ghost" data-x="reset">Reset</button><button class="btn" data-x="apply">Apply</button></div>`,
      { onClose: () => { if (!applied) { state = clone(base); render(); } } });
    w.querySelectorAll('input[type=range]').forEach(inp => inp.addEventListener('input', () => {
      v[inp.dataset.k] = +inp.value; inp.previousElementSibling.querySelector('em').textContent = inp.value; apply();
    }));
    w.addEventListener('click', e => {
      const x = e.target.closest('[data-x]')?.dataset.x;
      if (x === 'reset') { Object.keys(v).forEach(k => v[k] = 0); w.querySelectorAll('input[type=range]').forEach(i => { i.value = 0; i.previousElementSibling.querySelector('em').textContent = 0; }); apply(); }
      if (x === 'apply') {
        applied = true;
        const next = clone(state); state = base; closeModal();
        if (next.colors.join() !== base.colors.join()) commit(next);
      }
    });
  }

  // ---------- saved palettes ----------
  const loadSaved = () => JSON.parse(localStorage.getItem('hues.palettes') || '[]');
  function savePalette() {
    const saved = loadSaved(), key = state.colors.join('-');
    if (saved.some(p => p.colors.join('-') === key)) return toast('Palette already saved');
    saved.unshift({ colors: [...state.colors], at: Date.now() });
    localStorage.setItem('hues.palettes', JSON.stringify(saved));
    toast('Palette saved');
  }
  function libraryModal() {
    const draw = () => {
      const saved = loadSaved(), favs = JSON.parse(localStorage.getItem('hues.colors') || '[]');
      return `<h3>Palettes</h3>${saved.length ? `<div class="lib">${saved.map((p, i) => `
        <div class="lib-item"><button class="lib-pal" data-load="${i}">${p.colors.map(h => `<span style="background:#${h}"></span>`).join('')}</button>
        <button class="mini" data-del="${i}" title="Delete">${icon('x')}</button></div>`).join('')}</div>` : '<p class="muted">No saved palettes yet. Use Save to add the current one.</p>'}
        <h3>Colors</h3>${favs.length ? `<div class="fav-colors">${favs.map(h => `<span style="background:#${h}" title="#${h.toUpperCase()}" data-copy="${h.toUpperCase()}"></span>`).join('')}</div>` : '<p class="muted">Use the heart on a color to save it here.</p>'}`;
    };
    const w = modal('Library', draw(), { wide: true });
    const body = $('.modal-body', w);
    wireCopy(w);
    body.addEventListener('click', e => {
      const ld = e.target.closest('[data-load]'), del = e.target.closest('[data-del]');
      if (ld) { const p = loadSaved()[+ld.dataset.load]; closeModal(); commit({ colors: p.colors, locked: p.colors.map(() => false) }); }
      if (del) { const s = loadSaved(); s.splice(+del.dataset.del, 1); localStorage.setItem('hues.palettes', JSON.stringify(s)); body.innerHTML = draw(); }
    });
  }

  // ---------- "More" menu ----------
  const menu = $('#more-menu');
  function toggleMenu(force) {
    const open = force ?? menu.hidden;
    menu.hidden = !open;
    $('[data-action="more"]').classList.toggle('active', open);
  }
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('.more-wrap')) toggleMenu(false); });

  function settingsModal() {
    const opts = [['name', 'Name'], ['rgb', 'RGB'], ['hsb', 'HSB'], ['hsl', 'HSL'], ['cmyk', 'CMYK'], ['lab', 'LAB'], ['none', 'None']];
    const w = modal('Settings', `
      <div class="setting"><label for="s-info">Secondary info</label>
        <select id="s-info">${opts.map(([v, l]) => `<option value="${v}" ${settings.info === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <label class="setting"><span>Isolate colors<small>Separate the colors so neighbors don't influence how you see them</small></span><input type="checkbox" id="s-isolate" ${settings.isolate ? 'checked' : ''}></label>
      <label class="setting"><span>Zen mode<small>Hide the toolbar and color tools. Press Esc to exit</small></span><input type="checkbox" id="s-zen" ${settings.zen ? 'checked' : ''}></label>`);
    $('#s-info', w).addEventListener('change', e => { settings.info = e.target.value; saveSettings(); render(); });
    $('#s-isolate', w).addEventListener('change', e => { settings.isolate = e.target.checked; saveSettings(); });
    $('#s-zen', w).addEventListener('change', e => { settings.zen = e.target.checked; saveSettings(); if (settings.zen) { closeModal(); toast('Zen mode on — press Esc to exit'); } });
  }

  const METHODS = [
    ['auto', 'Auto', 'A different harmony each time'],
    ['analogous', 'Analogous', 'Neighboring hues'],
    ['monochromatic', 'Monochromatic', 'One hue, many tones'],
    ['shades', 'Shades', 'One hue, light to dark'],
    ['complementary', 'Complementary', 'Opposite hues'],
    ['splitComplementary', 'Split complementary', 'A hue and the two beside its opposite'],
    ['triadic', 'Triadic', 'Three evenly spaced hues'],
    ['tetradic', 'Square', 'Four evenly spaced hues'],
    ['random', 'Random', 'No rules at all'],
  ];
  function methodModal() {
    const w = modal('Generate method', `<div class="methods">${METHODS.map(([v, l, d]) => `
      <label class="method ${settings.method === v ? 'on' : ''}"><input type="radio" name="method" value="${v}" ${settings.method === v ? 'checked' : ''}>
        <span class="m-preview">${C.generate(Array(5).fill('808080'), Array(5).fill(false), v).map(h => `<i style="background:#${h}"></i>`).join('')}</span>
        <span><b>${l}</b><small>${d}</small></span></label>`).join('')}</div>`);
    w.addEventListener('change', e => {
      settings.method = e.target.value; saveSettings();
      w.querySelectorAll('.method').forEach(m => m.classList.toggle('on', m.querySelector('input').checked));
      toast(`Generate method: ${METHODS.find(m => m[0] === settings.method)[1]}`);
    });
  }

  function historyModal() {
    const draw = () => {
      const h = loadHistory();
      return h.length ? `<div class="lib">${h.map(key => `
        <div class="lib-item"><button class="lib-pal" data-hist="${key}">${key.split('-').map(c => `<span style="background:#${c}"></span>`).join('')}</button></div>`).join('')}</div>
        <div class="row-actions"><button class="btn ghost" data-x="clear">Clear history</button></div>`
        : '<p class="muted">Palettes you generate will show up here.</p>';
    };
    const w = modal('Palettes history', draw(), { wide: true });
    const body = $('.modal-body', w);
    body.addEventListener('click', e => {
      const p = e.target.closest('[data-hist]');
      if (p) { const colors = p.dataset.hist.split('-'); closeModal(); commit({ colors, locked: colors.map(() => false) }); }
      if (e.target.closest('[data-x="clear"]')) { localStorage.removeItem('hues.history'); body.innerHTML = draw(); }
    });
  }

  // Collage: a decorative image of the palette, rendered on a canvas.
  function drawCollage(cv, layout, labels) {
    const W = cv.width, H = cv.height, g = cv.getContext('2d'), cs = state.colors, n = cs.length;
    let seed = cs.reduce((a, c) => a + parseInt(c, 16), 0) % 2147483647 || 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const label = (hex, x, y, size = 22) => {
      if (!labels) return;
      g.fillStyle = '#' + C.textOn(hex); g.font = `600 ${size}px system-ui, sans-serif`; g.textAlign = 'center';
      g.fillText('#' + hex.toUpperCase(), x, y);
    };
    g.clearRect(0, 0, W, H);
    if (layout === 'mosaic') {
      // Recursive split into blocks, each painted with a palette color.
      const blocks = [[0, 0, W, H]];
      while (blocks.length < n * 2) {
        blocks.sort((a, b) => b[2] * b[3] - a[2] * a[3]);
        const [x, y, w, h] = blocks.shift(), t = 0.35 + rnd() * 0.3;
        if (w > h) blocks.push([x, y, w * t, h], [x + w * t, y, w * (1 - t), h]);
        else blocks.push([x, y, w, h * t], [x, y + h * t, w, h * (1 - t)]);
      }
      blocks.forEach((b, i) => { const c = cs[i % n]; g.fillStyle = '#' + c; g.fillRect(...b); if (i < n) label(c, b[0] + b[2] / 2, b[1] + b[3] / 2 + 8); });
    } else if (layout === 'circles') {
      g.fillStyle = '#' + cs[0]; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 28; i++) {
        const c = cs[1 + (i % (n - 1))];
        g.globalAlpha = 0.85; g.fillStyle = '#' + c; g.beginPath();
        g.arc(rnd() * W, rnd() * H, 40 + rnd() * 170, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      if (labels) cs.forEach((c, i) => { const x = (i + 0.5) * W / n; g.fillStyle = '#' + c; g.beginPath(); g.arc(x, H - 90, 46, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); label(c, x, H - 18, 18); });
    } else if (layout === 'stripes') {
      g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 6);
      const span = Math.hypot(W, H), sw = span / (n * 3);
      for (let i = 0; i < n * 3; i++) { g.fillStyle = '#' + cs[i % n]; g.fillRect(-span / 2 + i * sw, -span / 2, sw + 1, span); }
      g.restore();
      if (labels) cs.forEach((c, i) => { const x = 40 + i * ((W - 80) / n), w = (W - 80) / n - 12; g.fillStyle = '#fff'; g.fillRect(x, H - 110, w, 80); g.fillStyle = '#' + c; g.fillRect(x + 8, H - 102, 46, 64); g.fillStyle = '#222'; g.font = '600 18px system-ui'; g.textAlign = 'left'; g.fillText(c.toUpperCase(), x + 64, H - 64); });
    } else { // cards
      g.fillStyle = '#f4f4f6'; g.fillRect(0, 0, W, H);
      const pad = 40, cw = (W - pad * (n + 1)) / n, ch = H - pad * 2;
      cs.forEach((c, i) => {
        const x = pad + i * (cw + pad);
        g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.12)'; g.shadowBlur = 24; g.fillRect(x, pad, cw, ch); g.shadowBlur = 0;
        g.fillStyle = '#' + c; g.fillRect(x + 12, pad + 12, cw - 24, ch - (labels ? 110 : 24));
        if (labels) {
          g.fillStyle = '#1d1f24'; g.textAlign = 'left'; g.font = `700 ${Math.min(26, cw / 6)}px system-ui`; g.fillText('#' + c.toUpperCase(), x + 16, pad + ch - 58);
          g.fillStyle = '#6b7280'; g.font = `${Math.min(18, cw / 9)}px system-ui`; g.fillText(C.name(c), x + 16, pad + ch - 28);
        }
      });
    }
  }
  function collageModal() {
    const w = modal('Make a collage', `
      <div class="collage-opts">
        <div class="seg">${['mosaic', 'circles', 'stripes', 'cards'].map((l, i) => `<button data-layout="${l}" class="${i ? '' : 'on'}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div>
        <label class="check"><input type="checkbox" id="c-labels" checked> Show hex codes</label>
      </div>
      <canvas class="collage" width="1200" height="800"></canvas>
      <div class="row-actions"><button class="btn" data-x="dl">Download PNG</button></div>`, { wide: true });
    const cv = $('canvas', w);
    let layout = 'mosaic';
    const draw = () => drawCollage(cv, layout, $('#c-labels', w).checked);
    draw();
    w.addEventListener('click', e => {
      const b = e.target.closest('[data-layout]');
      if (b) { layout = b.dataset.layout; w.querySelectorAll('[data-layout]').forEach(x => x.classList.toggle('on', x === b)); draw(); }
      if (e.target.closest('[data-x="dl"]')) cv.toBlob(bl => download(bl, `palette-collage-${layout}.png`));
    });
    $('#c-labels', w).addEventListener('change', draw);
  }

  const TUTORIAL = [
    ['Press the spacebar', 'Hit the spacebar to generate a new color palette. Keep going until you find one you like.', null],
    ['Lock colors you like', 'Hover a color and click the lock. Locked colors stay put, and new palettes are built around them.', '.ct.lock'],
    ['Edit any color', 'Click a hex code to fine-tune it with sliders, a hex field or a color picker.', '.hex'],
    ['Explore shades', 'Use the shades button to see lighter and darker versions of a color, then click one to swap it in.', '[data-act="shades"]'],
    ['Drag to reorder', 'Grab the arrows handle and drag a color to a new position.', '[data-act="drag"]'],
    ['Add or remove colors', 'Hover the border between two colors and press + to insert a blend. Use × to remove a color.', '.add'],
    ['Undo and redo', 'Went too far? Use the arrows in the toolbar, or ⌘/Ctrl+Z and ⌘/Ctrl+Shift+Z.', '[data-action="undo"]'],
    ['Share and export', 'The address bar always holds your palette. Export gives you CSS, JSON, Tailwind, PNG and SVG.', '[data-action="export"]'],
    ['Make it yours', 'The … menu has the generate method, display settings, zen mode, your palettes history and collages.', '[data-action="more"]'],
  ];
  function tutorial(step = 0) {
    closeModal();
    localStorage.setItem('hues.tutorialSeen', '1');
    const wrap = document.createElement('div');
    wrap.className = 'tutorial';
    modalRoot.appendChild(wrap);
    let ring = null;
    const close = () => { wrap.remove(); ring?.remove(); currentClose = null; document.body.classList.remove('touring'); };
    const show = i => {
      step = i;
      const [title, text, sel] = TUTORIAL[i];
      ring?.remove(); ring = null;
      const target = sel && [...document.querySelectorAll(sel)].find(el => el.getBoundingClientRect().width);
      if (target) {
        const r = target.getBoundingClientRect();
        ring = document.createElement('div'); ring.className = 'tut-ring';
        Object.assign(ring.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
        modalRoot.appendChild(ring);
      }
      wrap.innerHTML = `<div class="tut-card">
        <button class="close" title="Close">${icon('x')}</button>
        <div class="tut-step">${i + 1} / ${TUTORIAL.length}</div><h2>${title}</h2><p>${text}</p>
        <div class="tut-nav"><button class="btn ghost" data-t="prev" ${i ? '' : 'disabled'}>Back</button>
          <div class="dots">${TUTORIAL.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
          <button class="btn" data-t="next">${i === TUTORIAL.length - 1 ? 'Done' : 'Next'}</button></div></div>`;
    };
    wrap.addEventListener('click', e => {
      if (e.target.closest('.close')) return close();
      const t = e.target.closest('[data-t]')?.dataset.t;
      if (t === 'prev' && step > 0) show(step - 1);
      if (t === 'next') step < TUTORIAL.length - 1 ? show(step + 1) : close();
    });
    // Columns only show their tools on hover; force them visible while the tour runs.
    document.body.classList.add('touring');
    currentClose = close;
    show(step);
  }

  // ---------- helpers ----------
  function wireCopy(root) {
    root.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c) copy(c.dataset.copy, `${c.dataset.copy} copied to clipboard`); });
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    toast(msg);
  }
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  // ---------- toolbar & keyboard ----------
  document.querySelector('.tools').addEventListener('click', e => {
    const a = e.target.closest('[data-action]')?.dataset.action;
    if (a === 'more') return toggleMenu();
    if (!menu.hidden) toggleMenu(false);
    ({ generate, undo, redo, view: viewModal, export: exportModal, adjust: adjustModal, save: savePalette, library: libraryModal,
      collage: collageModal, method: methodModal, settings: settingsModal, history: historyModal, tutorial: () => tutorial() })[a]?.();
  });
  const exitZen = () => { settings.zen = false; saveSettings(); };
  $('.zen-exit').addEventListener('click', exitZen);
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    const mod = e.metaKey || e.ctrlKey;
    if (e.key === 'Escape') {
      if (!menu.hidden) return toggleMenu(false);
      if (currentClose) return closeModal();
      if (openShades >= 0) { openShades = -1; return render(); }
      if (settings.zen) exitZen();
      return;
    }
    if (typing) return;
    if (e.code === 'Space' && !currentClose && !mod) { e.preventDefault(); return generate(); }
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); return (e.shiftKey || e.altKey) ? redo() : undo(); }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); return redo(); }
    if (mod && e.key.toLowerCase() === 'e') { e.preventDefault(); return exportModal(); }
    if (mod && e.key.toLowerCase() === 'i') { e.preventDefault(); return viewModal(); }
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); return savePalette(); }
    if (mod && e.key.toLowerCase() === 'p') { e.preventDefault(); return libraryModal(); }
  });
  window.addEventListener('hashchange', () => {
    const c = fromUrl();
    if (c && c.join('-') !== state.colors.join('-')) commit({ colors: c, locked: c.map(() => false) });
  });

  // ---------- boot ----------
  const initial = fromUrl();
  if (initial) commit({ colors: initial, locked: initial.map(() => false) }, { record: false });
  else commit({ colors: C.generate(Array(5).fill('000000'), Array(5).fill(false), settings.method), locked: Array(5).fill(false) }, { record: false });
  applySettings();
  recordHistory();
  if (!localStorage.getItem('hues.tutorialSeen')) tutorial();
})();
