(function () {
  const TB = (window.TB = window.TB || {});
  const fmtN = (d) => new Intl.NumberFormat('es-AR', { maximumFractionDigits: d, minimumFractionDigits: d });
  TB.num = (v, d = 0) => (v === null || v === undefined || v === '' || isNaN(+v) ? '—' : fmtN(d).format(+v));
  TB.corto = (v) => {
    if (v === null || v === undefined || v === '' || isNaN(+v)) return '—';
    v = +v;
    if (Math.abs(v) >= 1e6) return TB.num(v / 1e6, 2) + ' M';
    if (Math.abs(v) >= 1e4) return TB.num(v / 1e3, 1) + ' mil';
    return TB.num(v);
  };
  TB.pct = (v, d = 1) => (v === null || v === undefined || v === '' ? '—' : TB.num(v, d) + ' %');
  const soloDia = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s));
  TB.fecha = (s) => {
    if (!s) return '—';
    if (soloDia(s)) { const [y, m, d] = s.split('-'); return d + '/' + m + '/' + y.slice(2); }
    const t = new Date(s);
    if (isNaN(t)) return String(s);
    return t.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  };
  TB.dia = (s) => {
    if (!s) return '—';
    if (soloDia(s)) { const [, m, d] = s.split('-'); return d + '/' + m; }
    const t = new Date(s);
    return isNaN(t) ? String(s) : t.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
  };
  TB.hace = (s) => {
    if (!s) return '—';
    if (s === 'ahora') return 'ahora';
    const t = new Date(soloDia(s) ? s + 'T12:00:00' : s);
    if (isNaN(t)) return String(s);
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'recién';
    if (m < 60) return 'hace ' + m + ' min';
    const h = Math.round(m / 60);
    if (h < 24) return 'hace ' + h + ' h';
    const d = Math.round(h / 24);
    return 'hace ' + d + (d === 1 ? ' día' : ' días');
  };
  TB.fmt = (tipo, v) => {
    switch (tipo) {
      case 'texto': return v === null || v === undefined || v === '' ? '—' : String(v);
      case 'corto': return TB.corto(v);
      case 'pct': return TB.pct(v, 1);
      case 'pct0': return TB.pct(v, 0);
      case 'fecha': return TB.fecha(v);
      case 'dia': return TB.dia(v);
      case 'hace': return TB.hace(v);
      case 'fps': return v === null || v === undefined || v === '' ? 'sin medir' : TB.num(v, 0);
      case 'mb': return TB.num(v, 1) + ' MB';
      case 'signo': return (+v > 0 ? '+' : '') + TB.num(v);
      default: return TB.num(v);
    }
  };
  TB.el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = String(v);
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : String(v));
    }
    for (const k of kids.flat()) {
      if (k === null || k === undefined || k === false) continue;
      e.append(k.nodeType ? k : document.createTextNode(String(k)));
    }
    return e;
  };
  TB.st = (...ds) => {
    let st = 'ok';
    for (const d of ds) {
      const s = d && d.status;
      if (s === 'error' || s === 'missing') return 'error';
      if (s === 'loading') st = 'loading';
      else if (s !== 'ok' && st === 'ok') st = s || 'loading';
    }
    return st;
  };
  TB.vacio = (el, st, txt) => {
    if (st === 'ok') { el.classList.remove('dash-skeleton'); return false; }
    const cuerpo = (n) => {
      if (el.tagName === 'TBODY') {
        const cols = el.closest('table') ? el.closest('table').querySelectorAll('thead th').length : 1;
        el.replaceChildren(TB.el('tr', null, TB.el('td', { colspan: cols || 1 }, n)));
      } else el.replaceChildren(n);
    };
    if (st === 'loading') { el.classList.add('dash-skeleton'); cuerpo(el.tagName === 'TBODY' ? '' : '—'); return true; }
    el.classList.remove('dash-skeleton');
    if (st === 'error') { cuerpo(TB.el('span', { class: 'tb-fallo', text: txt || 'No se pudo cargar esta parte.' })); return true; }
    cuerpo('—');
    return true;
  };
  TB.palabras = {
    anda: 'anda', a_medias: 'a medias', falta: 'falta', pendiente: 'pendiente', en_curso: 'en curso', revision: 'en revisión',
    hecha: 'hecha', bloqueada: 'bloqueada', pausada: 'en pausa', alto: 'alto', medio: 'medio', bajo: 'bajo',
    grave: 'grave', molesta: 'molesta', menor: 'menor', abierto: 'abierto', sin_confirmar: 'sin confirmar',
    arreglado_sin_jugar: 'arreglado, falta jugarlo', arreglado: 'arreglado', vigilado: 'vigilado', cerrado: 'cerrado',
    bien: 'bien', 'atención': 'atención', mal: 'mal', aprobado: 'aprobado', cambios: 'aprobado con cambios', rechazado: 'rechazado',
    aprobada: 'aprobada', rechazada: 'rechazada', trabajando: 'trabajando', 'con tareas': 'con tareas', libre: 'libre',
    'falló': 'falló', hito: 'hito', decision: 'decisión', propuesta: 'propuesta', responsable: 'responsable', especialista: 'especialista',
    nuevo: 'nuevo', cambiado: 'cambiado', borrado: 'borrado', 'carpeta nueva': 'carpeta nueva', commit: 'commit', inicio: 'empezó',
    fin: 'terminó', avance: 'avance', bloqueo: 'bloqueo', error: 'error', nota: 'nota',
  };
  const TONO = {
    anda: 'ok', a_medias: 'warn', falta: 'muted', pendiente: 'muted', en_curso: 'info', revision: 'warn', hecha: 'ok', bloqueada: 'bad',
    pausada: 'muted', alto: 'bad', medio: 'warn', bajo: 'muted', grave: 'bad', molesta: 'warn', menor: 'muted', abierto: 'bad',
    sin_confirmar: 'warn', arreglado_sin_jugar: 'info', arreglado: 'ok', vigilado: 'warn', cerrado: 'ok', bien: 'ok', 'atención': 'warn',
    mal: 'bad', aprobado: 'ok', cambios: 'warn', rechazado: 'bad', aprobada: 'ok', rechazada: 'bad', trabajando: 'info',
    'con tareas': 'muted', libre: 'muted', 'falló': 'bad', 'sí': 'ok', no: 'warn', hito: 'info', decision: 'muted', propuesta: 'muted',
    error: 'bad', bloqueo: 'bad', fin: 'ok', commit: 'muted',
  };
  TB.palabra = (v) => (TB.palabras[v] !== undefined ? TB.palabras[v] : v === null || v === undefined ? '—' : String(v));
  TB.chip = (v, props, texto) => TB.el('span', Object.assign({ class: 'tb-chip tb-' + (TONO[v] || 'muted') }, props || {}), texto !== undefined ? texto : TB.palabra(v));
  const DEPTOS = ['Dirección', 'Diseño', 'Arquitectura', 'Programación', 'Arte', 'Audio', 'Calidad', 'Revisión'];
  TB.color = (depto) => {
    const i = DEPTOS.indexOf(depto);
    const c = dash.colors || [];
    return i < 0 || !c.length ? 'var(--color-fg-muted)' : c[i % c.length];
  };
  TB.punto = (depto) => TB.el('span', { class: 'tb-dot', style: 'background:' + TB.color(depto) });
  TB.marca = (src, campo, where, texto, tag) => TB.el(tag || 'span', { 'data-source': src, 'data-field': campo, 'data-where': where }, texto);
  TB.enc = (v) => String(v === null || v === undefined ? '' : v).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D');
  TB.filas = (tbody, rows, cols, opts) => {
    opts = opts || {};
    const tabla = tbody.closest('table');
    const clave = tabla ? tabla.dataset.rowKey : '';
    if (!rows.length) {
      tbody.replaceChildren(TB.el('tr', null, TB.el('td', { colspan: cols.length, class: 'tb-nada', text: opts.vacio || 'Nada por ahora.' })));
      return;
    }
    tbody.replaceChildren(...rows.map((r) => {
      const key = clave ? (clave.includes(',') ? clave.split(',').map((k) => encodeURIComponent(String(r[k] === null || r[k] === undefined ? '' : r[k]))).join(',') : String(r[clave] === null || r[clave] === undefined ? '' : r[clave])) : null;
      const tr = TB.el('tr', { 'data-key': key, class: opts.click ? 'tb-click' + (opts.sel && opts.sel(r) ? ' tb-sel' : '') : null });
      if (opts.click) tr.addEventListener('click', () => opts.click(r));
      for (const c of cols) {
        const v = r[c.f];
        const cont = c.fmt ? c.fmt(v, r) : TB.fmt(c.tipo || 'texto', v);
        tr.append(TB.el('td', { class: c.cls || null }, cont));
      }
      return tr;
    }));
  };
  TB.tips = (box) => {
    let tip = box.querySelector(':scope > .tb-tip');
    if (!tip) { tip = TB.el('div', { class: 'tb-tip', hidden: true }); box.append(tip); }
    box.onpointermove = (ev) => {
      const t = ev.target.closest && ev.target.closest('[data-tip]');
      if (!t || !box.contains(t)) { tip.hidden = true; return; }
      tip.textContent = t.getAttribute('data-tip');
      tip.hidden = false;
      const r = box.getBoundingClientRect();
      let x = ev.clientX - r.left + 12;
      const y = ev.clientY - r.top + 14;
      x = Math.max(0, Math.min(x, box.clientWidth - tip.offsetWidth - 2));
      tip.style.left = x + 'px';
      tip.style.top = y + 'px';
    };
    box.onpointerleave = () => { tip.hidden = true; };
  };
  // Gráfico de barras (apiladas si hay varias series), en SVG simple, sin bibliotecas.
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, at, txt) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(at || {})) if (v !== null && v !== undefined) e.setAttribute(k, String(v));
    if (txt !== undefined) e.textContent = String(txt);
    return e;
  };
  TB.barras = (box, rows, o) => {
    const W = Math.max(280, box.clientWidth || 0), H = o.alto || 170, m = { t: 16, r: 8, b: 26, l: 36 };
    const suma = (r) => o.series.reduce((s, se) => s + (+se.v(r) || 0), 0);
    const max = Math.max(1, ...rows.map(suma));
    const crudo = max / 4, mag = Math.pow(10, Math.floor(Math.log10(crudo)));
    const paso = [1, 2, 5, 10].map((k) => k * mag).find((p) => p >= crudo) || mag * 10;
    const tope = Math.max(paso, Math.ceil(max / paso) * paso);
    const y = (v) => H - m.b - ((H - m.t - m.b) * v) / tope;
    const ancho = (W - m.l - m.r) / Math.max(1, rows.length);
    const bw = Math.max(2, ancho * (o.relleno || 0.7));
    const svg = sv('svg', { class: 'tb-svg', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': o.aria || '' });
    const g = svg.appendChild(sv('g', { class: 'tb-grid' }));
    for (let v = 0; v <= tope + 1e-9; v += paso) {
      g.append(sv('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }));
      g.append(sv('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end' }, TB.num(v)));
    }
    const cada = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((W - m.l) / 48))));
    rows.forEach((r, i) => {
      const x0 = m.l + i * ancho + (ancho - bw) / 2;
      let base = 0;
      for (const se of o.series) {
        const v = +se.v(r) || 0;
        if (v > 0) svg.append(sv('rect', { x: x0, y: y(base + v), width: bw, height: y(base) - y(base + v), rx: 2, style: 'fill:' + se.color, 'data-tip': se.tip(r) }));
        base += v;
      }
      if (o.total) svg.append(sv('text', { x: x0 + bw / 2, y: y(base) - 4, 'text-anchor': 'middle' }, o.total(r)));
      if (i % cada === 0) svg.append(sv('text', { x: x0 + bw / 2, y: H - m.b + 16, 'text-anchor': 'middle' }, o.etiqueta(r)));
    });
    svg.append(sv('line', { class: 'tb-eje', x1: m.l, x2: W - m.r, y1: y(0), y2: y(0) }));
    box.replaceChildren(svg);
    TB.tips(box);
  };
  TB.fila = (d, el) => {
    const rows = (d && d.data) || [];
    if (!Array.isArray(rows)) return null;
    if (el.dataset.where) {
      const [k, v] = el.dataset.where.split('=').map((s) => decodeURIComponent(s));
      return rows.find((r) => String(r[k]) === v) || null;
    }
    return rows[+(el.dataset.row || 0)] || null;
  };
  dash.draw('campo', (el) => {
    const d = dash.data(el.dataset.source);
    if (TB.vacio(el, TB.st(d))) return;
    let v;
    if (el.dataset.field) { const r = TB.fila(d, el); v = r ? r[el.dataset.field] : null; } else v = d.data;
    el.textContent = TB.fmt(el.dataset.fmt || 'num', v);
  });
  dash.draw('campo-chip', (el) => {
    const d = dash.data(el.dataset.source);
    if (TB.vacio(el, TB.st(d))) return;
    const r = TB.fila(d, el);
    const v = r ? r[el.dataset.field] : null;
    el.replaceChildren(TB.chip(v));
  });
  dash.draw('fresco', {
    mount() { return setInterval(() => dash.draw('fresco'), 60000); },
    update(el) {
      const d = dash.data('resumen');
      if (TB.vacio(el, TB.st(d))) return;
      const g = d.data[0] ? d.data[0].generado : '';
      el.replaceChildren(TB.el('span', { 'data-source': 'resumen', 'data-field': 'generado', 'data-row': '0', text: TB.hace(g) }), ' (' + TB.fecha(g) + ')');
    },
    unmount(el, t) { clearInterval(t); },
  });
  // Pestañas: solo escuchan y cambian hidden y aria-selected.
  const vistas = () => Array.from(document.querySelectorAll('.tb-view'));
  TB.abrir = (id, link) => {
    const v = vistas();
    if (!v.some((s) => s.id === id)) id = 'resumen';
    v.forEach((s) => { s.hidden = s.id !== id; });
    document.querySelectorAll('.tb-tab').forEach((b) => {
      const on = b.getAttribute('data-tab') === id;
      b.setAttribute('aria-selected', String(on));
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    if (link) {
      dash.setLink(id);
      const s = document.getElementById(id);
      if (s && s.getBoundingClientRect().top < 0) s.scrollIntoView({ block: 'start' });
    }
  };
  document.querySelectorAll('.tb-tab').forEach((b) => b.addEventListener('click', () => TB.abrir(b.getAttribute('data-tab'), true)));
  const h = decodeURIComponent((location.hash || '').slice(1));
  let inicial = TB.web ? 'ahora' : 'resumen';
  if (h) {
    const t = document.getElementById(h);
    const s = t && (t.classList.contains('tb-view') ? t : t.closest('.tb-view'));
    if (s) inicial = s.id;
  }
  TB.abrir(inicial, false);
  let antes = null;
  window.addEventListener('beforeprint', () => { antes = vistas().map((s) => s.hidden); vistas().forEach((s) => { s.hidden = false; }); });
  window.addEventListener('afterprint', () => { if (antes) vistas().forEach((s, i) => { s.hidden = antes[i]; }); antes = null; });
})();
